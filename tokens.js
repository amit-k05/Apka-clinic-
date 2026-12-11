import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Token, { Counter } from "../models/Token.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { phone, name, address } from "./auth.js";
import { wrap, today } from "../lib/util.js";

const r = Router();
r.use(requireAuth);
const ACTIVE = ["waiting", "in_consult"];
const notify = (req) => req.app.get("io").emit("queue:update");

// Patient or reception creates a token
r.post("/", requireRole("patient", "reception"), wrap(async (req, res) => {
  const date = today();
  let info;
  if (req.user.role === "patient") {
    if (await Token.exists({ date, patient: req.user.id, status: { $in: ACTIVE } }))
      return res.status(409).json({ message: "You already have an active token today" });
    const me = await User.findById(req.user.id);
    info = { patient: me.id, patientName: me.name, patientPhone: me.phone, patientAddress: me.address || undefined };
  } else {
    const b = z.object({ name, phone: z.union([phone, z.literal("")]).optional(), address: z.union([address, z.literal("")]).optional() }).parse(req.body);
    const linked = b.phone ? await User.findOne({ phone: b.phone, role: "patient" }) : null;
    info = { patient: linked?.id, patientName: b.name, patientPhone: b.phone || undefined, patientAddress: b.address || linked?.address || undefined };
  }
  const { seq } = await Counter.findOneAndUpdate({ _id: date }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  const t = await Token.create({ ...info, date, number: seq, createdBy: req.user.id });
  notify(req);
  res.status(201).json(t);
}));

// Patient: only their own data
r.get("/mine", requireRole("patient"), wrap(async (req, res) => {
  const date = today();
  const active = await Token.findOne({ date, patient: req.user.id, status: { $in: ACTIVE } });
  const nowServing = await Token.findOne({ date, status: "in_consult" }).sort({ number: -1 }).select("number");
  const ahead = active && active.status === "waiting"
    ? await Token.countDocuments({ date, status: "waiting", number: { $lt: active.number } })
    : 0;
  const history = await Token.find({ patient: req.user.id }).sort({ createdAt: -1 }).limit(10).select("date number status");
  res.json({ active, ahead, nowServing: nowServing?.number ?? null, history });
}));

// Staff: today's full queue
r.get("/queue", requireRole("reception", "doctor", "owner"), wrap(async (req, res) => {
  res.json(await Token.find({ date: today() }).sort({ number: 1 }));
}));

// Minimal public-safe data for the waiting-room TV: token number + name only (no phone / address)
r.get("/board", requireRole("reception", "doctor", "owner"), wrap(async (req, res) => {
  res.json(await Token.find({ date: today(), status: { $in: ACTIVE } }).sort({ number: 1 }).select("number patientName status"));
}));

// Owner backup: every stored token (the retained last 30 days), oldest first
r.get("/export", requireRole("owner"), wrap(async (req, res) => {
  const list = await Token.find().sort({ date: 1, number: 1 }).populate("doctor", "name").lean();
  res.json(list.map((t) => ({
    date: t.date, number: t.number, name: t.patientName, phone: t.patientPhone || "", address: t.patientAddress || "",
    status: t.status, doctor: t.doctor?.name || "", calledAt: t.calledAt, finishedAt: t.finishedAt,
  })));
}));

r.get("/stats", requireRole("owner"), wrap(async (req, res) => {
  const list = await Token.find({ date: today() }).populate("doctor", "name");
  const byStatus = {};
  const byDoctor = {};
  for (const t of list) {
    byStatus[t.status] = (byStatus[t.status] || 0) + 1;
    if (t.status === "done" && t.doctor) byDoctor[t.doctor.name] = (byDoctor[t.doctor.name] || 0) + 1;
  }
  res.json({ total: list.length, byStatus, byDoctor });
}));

// Doctor: finish current patient, call the next one
r.post("/next", requireRole("doctor"), wrap(async (req, res) => {
  const date = today();
  await Token.updateMany({ date, status: "in_consult", doctor: req.user.id }, { status: "done", finishedAt: new Date() });
  const t = await Token.findOneAndUpdate(
    { date, status: "waiting" },
    { status: "in_consult", doctor: req.user.id, calledAt: new Date() },
    { sort: { number: 1 }, new: true }
  );
  notify(req);
  res.json({ token: t, message: t ? undefined : "No one is waiting" });
}));

// Each role may only make certain changes
const ALLOWED = { patient: ["cancelled"], reception: ["cancelled", "skipped", "waiting"], doctor: ["done", "skipped"] };
r.patch("/:id", wrap(async (req, res) => {
  const { status } = z.object({ status: z.enum(["done", "skipped", "cancelled", "waiting"]) }).parse(req.body);
  if (!ALLOWED[req.user.role]?.includes(status))
    return res.status(403).json({ message: "You are not allowed to do this" });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Token not found" });
  const t = await Token.findOne({ _id: req.params.id, date: today() });
  if (!t) return res.status(404).json({ message: "Token not found" });
  if (status === "waiting") {
    // Reception can bring a skipped / cancelled patient back (same token number)
    if (!["skipped", "cancelled"].includes(t.status))
      return res.status(400).json({ message: "Only a skipped or cancelled token can be restored" });
    if (t.patient && (await Token.exists({ date: t.date, patient: t.patient, status: { $in: ACTIVE }, _id: { $ne: t._id } })))
      return res.status(409).json({ message: "This patient already has an active token today" });
    t.doctor = undefined;
    t.calledAt = undefined;
  } else if (!ACTIVE.includes(t.status)) {
    return res.status(404).json({ message: "Token not found or already closed" });
  }
  if (req.user.role === "patient" && (!t.patient?.equals(req.user.id) || t.status !== "waiting"))
    return res.status(403).json({ message: "You can only cancel your own waiting token" });
  if (status === "done" && t.status !== "in_consult")
    return res.status(400).json({ message: "Only the patient in consultation can be marked done" });
  t.status = status;
  if (status === "done") t.finishedAt = new Date();
  await t.save();
  notify(req);
  res.json(t);
}));

export default r;
