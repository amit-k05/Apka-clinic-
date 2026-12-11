import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { phone, password, name } from "./auth.js";
import { wrap } from "../lib/util.js";

const r = Router();
r.use(requireAuth, requireRole("owner")); // everything here is owner-only

r.get("/", wrap(async (req, res) => {
  res.json(await User.find({ role: { $in: ["doctor", "reception"] } }).select("name phone role active").sort({ role: 1, name: 1 }));
}));

// Staff accounts can only be created here — never through public registration
r.post("/", wrap(async (req, res) => {
  const b = z.object({ name, phone, password, role: z.enum(["doctor", "reception"]) }).parse(req.body);
  const u = await User.create({ ...b, password: await bcrypt.hash(b.password, 12) });
  res.status(201).json({ id: u.id, name: u.name, phone: u.phone, role: u.role, active: u.active });
}));

r.patch("/:id", wrap(async (req, res) => {
  const b = z.object({ active: z.boolean().optional(), password: password.optional() }).parse(req.body);
  const u = await User.findOne({ _id: req.params.id, role: { $in: ["doctor", "reception"] } });
  if (!u) return res.status(404).json({ message: "Staff member not found" });
  if (b.active !== undefined) u.active = b.active;
  if (b.password) u.password = await bcrypt.hash(b.password, 12);
  if (b.active === false || b.password) u.tokenVersion += 1; // force logout everywhere
  await u.save();
  res.json({ id: u.id, active: u.active });
}));

export default r;
