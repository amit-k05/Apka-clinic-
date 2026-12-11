import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { api, getToken } from "./api";

// Loads data, then reloads whenever the server says the queue changed
export function useLive(path) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => api(path).then((d) => { setData(d); setErr(""); }).catch((e) => setErr(e.message)), [path]);
  useEffect(() => {
    load();
    const s = io({ auth: (cb) => cb({ token: getToken() }) });
    s.on("queue:update", load);
    return () => s.disconnect();
  }, [load]);
  return { data, err, reload: load };
}

// Runs an action, shows its error, then reloads
export function useRun(reload) {
  const [err, setErr] = useState("");
  const run = async (fn) => {
    try { setErr(""); await fn(); reload && reload(); } catch (e) { setErr(e.message); }
  };
  return { err, run };
}
