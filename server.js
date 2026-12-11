import "dotenv/config";
import http from "http";
import express from "express";
import mongoose from "mongoose";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { ZodError } from "zod";
import authRoutes from "./routes/auth.js";
import staffRoutes from "./routes/staff.js";
import tokenRoutes from "./routes/tokens.js";
import { startRetention } from "./lib/retention.js";

// Fail early with a clear message instead of a confusing crash
const missing = ["MONGO_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`\n❌ backend/.env mein ye values missing hain: ${missing.join(", ")}`);
  console.error("   backend/.env.example ko copy karke .env naam do aur values bharo.\n");
  process.exit(1);
}

const origin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const app = express();
const server = http.createServer(app);

// Realtime: only logged-in users may connect
const io = new Server(server, { cors: { origin, credentials: true } });
io.use((socket, next) => {
  try {
    socket.user = jwt.verify(socket.handshake.auth?.token, process.env.JWT_ACCESS_SECRET);
    next();
  } catch {
    next(new Error("unauthorized"));
  }
});
app.set("io", io);

app.use(helmet());
app.use(cors({ origin, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

const authLimiter = rateLimit({ windowMs: 15 * 60e3, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: "Too many attempts. Please try again in 15 minutes." } });
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/setup-owner", authLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/tokens", tokenRoutes);

app.use((err, req, res, next) => {
  if (err instanceof ZodError) return res.status(400).json({ message: err.issues[0].message });
  if (err.code === 11000) return res.status(409).json({ message: "This phone number is already registered" });
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

try {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  console.log("MongoDB connected");
} catch (e) {
  console.error("\n❌ MongoDB se connect nahi ho paya:", e.message);
  console.error("   MongoDB chalu hai? backend/.env ka MONGO_URI sahi hai?\n");
  process.exit(1);
}
startRetention();
server.listen(process.env.PORT || 5000, () => console.log("API running on port", process.env.PORT || 5000));
