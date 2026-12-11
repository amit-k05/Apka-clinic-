import mongoose from "mongoose";

const tokenSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, index: true },
    number: { type: Number, required: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    patientName: { type: String, required: true },
    patientPhone: String,
    patientAddress: String,
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: ["waiting", "in_consult", "done", "skipped", "cancelled"],
      default: "waiting",
    },
    calledAt: Date,
    finishedAt: Date,
  },
  { timestamps: true }
);
tokenSchema.index({ date: 1, number: 1 }, { unique: true });

const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });

export const Counter = mongoose.model("Counter", counterSchema);
export default mongoose.model("Token", tokenSchema);
