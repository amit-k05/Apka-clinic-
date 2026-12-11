import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../auth";
import { Btn, Card, Err, Input } from "../components/ui";

const options = [
  { role: "patient", label: "Patient", hint: "Token lo, apni baari dekho" },
  { role: "doctor", label: "Doctor", hint: "Mareez dekho" },
  { role: "reception", label: "Reception", hint: "Walk-in aur queue" },
  { role: "owner", label: "Owner", hint: "Staff aur stats" },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState(null); // null → show the option screen first
  const [f, setF] = useState({ phone: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    fetch("/api/auth/setup-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setNeedsSetup(d.needsSetup))
      .catch(() => {});
  }, []);

  const choose = (r) => { setRole(r); setErr(""); setF({ phone: "", password: "" }); };

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setErr("Enter a valid 10-digit mobile number");
    if (!f.password) return setErr("Enter your password");
    setBusy(true);
    try {
      const user = await login({ ...f, role });
      navigate(homeFor[user.role], { replace: true });
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  if (!role)
    return (
      <div className="min-h-dvh grid place-items-center p-4">
        <Card className="w-full max-w-sm">
          <h1 className="text-xl font-bold mb-1">Aapka Clinic</h1>
          <p className="text-sm text-slate-400 mb-4">Aap kaun hain? Apna option chuno</p>
          {needsSetup && (
            <p className="text-sm text-amber-300 mb-3">
              Abhi koi owner account nahi hai. <Link to="/setup" className="underline">Pehle owner banao</Link>.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            {options.map((o) => (
              <button key={o.role} onClick={() => choose(o.role)} className="min-h-24 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 transition p-3 text-left">
                <p className="font-semibold">{o.label}</p>
                <p className="text-xs text-slate-400 mt-1">{o.hint}</p>
              </button>
            ))}
          </div>
        </Card>
      </div>
    );

  const label = options.find((o) => o.role === role).label;
  return (
    <div className="min-h-dvh grid place-items-center p-4">
      <Card className="w-full max-w-sm">
        <button onClick={() => setRole(null)} className="text-sm text-slate-400 mb-2 min-h-11">← Option badlo</button>
        <h1 className="text-xl font-bold mb-1">{label} Login</h1>
        <p className="text-sm text-slate-400 mb-4">Apna mobile number aur password daalo</p>
        <form onSubmit={submit} className="space-y-3">
          <Input inputMode="numeric" maxLength={10} placeholder="Mobile number" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} />
          <Input type="password" placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <Err msg={err} />
          <Btn className="w-full" disabled={busy}>{busy ? "Please wait…" : "Login"}</Btn>
        </form>
        <p className="text-sm text-slate-400 mt-4">New here? <Link to={`/register?role=${role}`} className="text-emerald-400">Register as {label}</Link></p>
      </Card>
    </div>
  );
}
