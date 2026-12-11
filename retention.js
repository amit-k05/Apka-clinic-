import Token, { Counter } from "../models/Token.js";

// Rolling retention: keep the last RETENTION_DAYS days (default 30).
// Once data is older than that, the oldest day is deleted automatically — one day drops off as each new day arrives.
const DAYS = Number(process.env.RETENTION_DAYS) || 30;
const istDate = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export async function purgeOld() {
  const cutoff = istDate(Date.now() - DAYS * 864e5);
  const t = await Token.deleteMany({ date: { $lt: cutoff } });
  await Counter.deleteMany({ _id: { $lt: cutoff } }); // per-day token counters
  if (t.deletedCount) console.log(`Retention: ${t.deletedCount} token(s) older than ${cutoff} deleted`);
}

export function startRetention() {
  const run = () => purgeOld().catch((e) => console.error("Retention error:", e.message));
  run(); // at startup
  setInterval(run, 60 * 60e3); // then hourly — safe to repeat, it only removes what is outside the window
  console.log(`Retention: keeping last ${DAYS} days of data`);
}
