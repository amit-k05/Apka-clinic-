// Access token lives in memory only (not localStorage). The refresh token is an httpOnly cookie.
let accessToken = null;
export const setToken = (t) => (accessToken = t);
export const getToken = () => accessToken;

const send = (path, opts) =>
  fetch("/api" + path, {
    method: opts.method || "GET",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

export async function api(path, opts = {}) {
  let res;
  try { res = await send(path, opts); }
  catch { throw new Error("Server se connect nahi ho paya. Backend (npm run dev) chal raha hai?"); }
  if (res.status === 401 && !["/auth/login", "/auth/register", "/auth/refresh", "/auth/setup-owner"].includes(path)) {
    const rr = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" });
    if (rr.ok) {
      accessToken = (await rr.json()).accessToken;
      res = await send(path, opts);
    }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (data.message) throw new Error(data.message);
    if (res.status >= 500) throw new Error("Server se connect nahi ho paya. Backend (npm run dev) aur MongoDB chal rahe hain?");
    if (res.status === 429) throw new Error("Too many attempts. Please try again in 15 minutes.");
    throw new Error("Something went wrong");
  }
  return data;
}
