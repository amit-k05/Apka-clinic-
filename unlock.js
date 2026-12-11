// Usage: node scripts/unlock.js 9876543210   → clears a login lock after too many wrong attempts
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";

const phone = process.argv[2];
if (!phone) { console.error("Usage: node scripts/unlock.js <10-digit phone>"); process.exit(1); }
await mongoose.connect(process.env.MONGO_URI);
const u = await User.findOneAndUpdate({ phone }, { failedAttempts: 0, $unset: { lockUntil: 1 } });
console.log(u ? `Unlocked ${u.name} (${u.role})` : "No user with that phone");
await mongoose.disconnect();
