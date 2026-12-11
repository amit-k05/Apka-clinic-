import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { z } from "zod";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { wrap } from "../lib/util.js";

const r = Router();

export const phone = z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number");
export const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Za-z]/, "Password needs a letter")
  .regex(/\d/, "Password needs a number");
export const name = z.string().trim().min(2, "Name is too short").max(80);
export const address = z.string().trim().min(5, "Address is too short").max(200);

const publicUser = (u) => ({ id: u.id, name: u.name, phone: u.phone, address: u.address || "", role: u.role });
const accessToken = (u) =>
  jwt.sign({ id: u.id, role: u.role, tv: u.tokenVersion }, process.env.JWT_ACCESS_SECRET, { expiresIn: "15m" });
const startSession = (res, u) => {
  res.cookie(
    "rt",
    jwt.sign({ id: u.id, tv: u.tokenVersion }, process.env.JWT_REFRESH_SECRET, { expiresIn: "7d" }),
    { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth", maxAge: 7 * 864e5 }
  );
  res.json({ accessToken: accessToken(u), user: publicUser(u) });
};

// Everyone can register from the app. Patients are open; doctor / reception / owner need the clinic's secret code
// (STAFF_SIGNUP_CODE for doctor + reception, OWNER_SETUP_KEY for owner), otherwise anyone on the internet could make themselves an owner.
const roles = ["patient", "reception", "doctor", "owner"];
const safeEqual = (a, b) => {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};
const realCode = (v) => (v && !/^(choose_|put_)/.test(v) ? v : null); // example placeholders never count

r.post("/register", wrap(async (req, res) => {
  const b = z.object({
    name, phone, password,
    role: z.enum(roles).default("patient"),
    address: z.union([address, z.literal("")]).optional(),
    code: z.string().max(100).optional(),
  }).parse(req.body);
  if (b.role === "patient" && !b.address) return res.status(400).json({ message: "Address is too short" });
  if (b.role !== "patient") {
    const want = realCode(b.role === "owner" ? process.env.OWNER_SETUP_KEY : process.env.STAFF_SIGNUP_CODE);
    if (!want) return res.status(403).json({ message: `${b.role} registration is not switched on yet. Set the clinic code in backend/.env (see README).` });
    if (!safeEqual(b.code || "", want)) return res.status(403).json({ message: "Invalid clinic code" });
  }
  const u = await User.create({ name: b.name, phone: b.phone, address: b.address || undefined, password: await bcrypt.hash(b.password, 12), role: b.role });
  startSession(res, u);
}));

// Public: lets the login page show a "create owner" link on a fresh install
r.get("/setup-status", wrap(async (req, res) => {
  res.json({ needsSetup: !(await User.exists({ role: "owner" })) });
}));

r.post("/login", wrap(async (req, res) => {
  const b = z.object({ phone, password: z.string().min(1), role: z.enum(["patient", "reception", "doctor", "owner"]).optional() }).parse(req.body);
  const u = await User.findOne({ phone: b.phone }).select("+password");
  if (u?.lockUntil && u.lockUntil > new Date())
    return res.status(423).json({ message: "Too many wrong attempts. Try again in 15 minutes." });
  const ok = u && (await bcrypt.compare(b.password, u.password));
  if (!ok) {
    if (u) {
      u.failedAttempts += 1;
      if (u.failedAttempts >= 5) { u.lockUntil = new Date(Date.now() + 15 * 60e3); u.failedAttempts = 0; }
      await u.save();
    }
    return res.status(401).json({ message: "Invalid phone or password" });
  }
  // The option chosen on the login screen must match the account's real role
  if (b.role && u.role !== b.role)
    return res.status(403).json({ message: `This is not a ${b.role} account. Please choose the correct option.` });
  if (!u.active) return res.status(403).json({ message: "Account is disabled. Contact the clinic." });
  u.failedAttempts = 0; u.lockUntil = undefined;
  await u.save();
  startSession(res, u);
}));

// Patients can update their own name and address (the mobile number is the login ID, so it stays fixed)
r.patch("/profile", requireAuth, wrap(async (req, res) => {
  const b = z.object({ name, address }).parse(req.body);
  const u = await User.findByIdAndUpdate(req.user.id, b, { new: true });
  res.json(publicUser(u));
}));

r.post("/refresh", wrap(async (req, res) => {
  try {
    const p = jwt.verify(req.cookies.rt, process.env.JWT_REFRESH_SECRET);
    const u = await User.findById(p.id);
    if (!u || !u.active || u.tokenVersion !== p.tv) throw new Error();
    res.json({ accessToken: accessToken(u), user: publicUser(u) });
  } catch {
    res.status(401).json({ message: "Please login again" });
  }
}));

r.post("/logout", (req, res) => {
  res.clearCookie("rt", { path: "/api/auth" });
  res.json({ ok: true });
});

r.get("/me", requireAuth, wrap(async (req, res) => res.json(publicUser(await User.findById(req.user.id)))));

// Changing password logs out every other device
r.post("/change-password", requireAuth, wrap(async (req, res) => {
  const b = z.object({ current: z.string().min(1), next: password }).parse(req.body);
  const u = await User.findById(req.user.id).select("+password");
  if (!(await bcrypt.compare(b.current, u.password)))
    return res.status(400).json({ message: "Current password is wrong" });
  u.password = await bcrypt.hash(b.next, 12);
  u.tokenVersion += 1;
  await u.save();
  startSession(res, u);
}));

// One-time: creates the first owner. Locked forever once an owner exists.
r.post("/setup-owner", wrap(async (req, res) => {
  if (await User.exists({ role: "owner" })) return res.status(403).json({ message: "Owner already exists" });
  const b = z.object({ name, phone, password, setupKey: z.string() }).parse(req.body);
  if (!process.env.OWNER_SETUP_KEY || b.setupKey !== process.env.OWNER_SETUP_KEY)
    return res.status(403).json({ message: "Wrong setup key" });
  const u = await User.create({ name: b.name, phone: b.phone, password: await bcrypt.hash(b.password, 12), role: "owner" });
  startSession(res, u);
}));

export default r;
