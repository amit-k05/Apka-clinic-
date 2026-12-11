import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, unique: true },
    address: { type: String, trim: true, maxlength: 200 }, // patients
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["patient", "reception", "doctor", "owner"], default: "patient" },
    active: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 }, // bump to kill all sessions
    failedAttempts: { type: Number, default: 0 },
    lockUntil: Date,
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
