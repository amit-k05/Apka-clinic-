import { createContext, useContext, useEffect, useState } from "react";
import { api, setToken } from "./api";

export const homeFor = { patient: "/patient", reception: "/reception", doctor: "/doctor", owner: "/owner" };

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) { setToken(d.accessToken); setUser(d.user); } })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const start = (d) => { setToken(d.accessToken); setUser(d.user); return d.user; };
  const post = (path) => async (body) => start(await api(path, { method: "POST", body }));

  const updateProfile = async (body) => setUser(await api("/auth/profile", { method: "PATCH", body }));

  const logout = async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setToken(null);
    setUser(null);
  };

  return (
    <Ctx.Provider value={{ user, ready, logout, updateProfile, login: post("/auth/login"), register: post("/auth/register"), setupOwner: post("/auth/setup-owner") }}>
      {children}
    </Ctx.Provider>
  );
}
