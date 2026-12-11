import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { homeFor, useAuth } from "../auth";
import { Btn, Card, Err, Input } from "../components/ui";

const roles = [
  { role: "patient", label: "Patient" },
  { role: "doctor", label: "Doctor" },
  { role: "reception", label: "Reception" },
  { role: "owner", label: "Owner" },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const role = roles.some((r) => r.role === params.get("role")) ? params.get("role") : "patient";
  const staff = role !== "patient";
  const [f, setF] = useState({ name: "", phone: "", address: "", password: "", code: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setErr("Enter a valid 10-digit mobile number");
    setBusy(true);
    try {
      const user = await register({ ...f, role });
      navigate(homeFor[user.role], { replace: true }); // straight to this role's own page
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh grid place-items-center p-4">
      <Card className="w-full max-w-sm">
        <h1 className="text-xl font-bold mb-1">Register</h1>
        <p className="text-sm text-slate-400 mb-3">Apna role chuno aur account banao</p>
        <div className="grid grid-cols-4 gap-2 mb-4">
          {roles.map((r) => (
            <button key={r.role} type="button" onClick={() => { setParams({ role: r.role }); setErr(""); }}
              className={`min-h-11 rounded-xl text-xs font-medium ${role === r.role ? "bg-emerald-600" : "bg-slate-800 hover:bg-slate-700"}`}>
              {r.label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-3">
          <Input placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input inputMode="numeric" maxLength={10} placeholder="Mobile number" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} />
          <Input placeholder={staff ? "Address (optional)" : "Address (ghar ka pata)"} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
          <Input type="password" placeholder="Password (8+ chars, letter + number)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          {staff && (
            <>
              <Input placeholder={role === "owner" ? "Owner setup key" : "Clinic staff code"} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} />
              <p className="text-xs text-slate-500">Ye code clinic ke owner ke paas hota hai (backend/.env mein set kiya hua).</p>
            </>
          )}
          <Err msg={err} />
          <Btn className="w-full" disabled={busy}>{busy ? "Please wait…" : `Create ${role} account`}</Btn>
        </form>
        <p className="text-sm text-slate-400 mt-4">Already registered? <Link to="/login" className="text-emerald-400">Login</Link></p>
      </Card>
    </div>
  );
}
