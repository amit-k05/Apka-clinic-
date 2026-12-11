import { useState } from "react";
import { useAuth } from "../auth";
import { Btn, Card, Err, Input } from "../components/ui";

// One-time page to create the first owner (needs OWNER_SETUP_KEY from backend/.env)
export default function Setup() {
  const { setupOwner } = useAuth();
  const [f, setF] = useState({ name: "", phone: "", password: "", setupKey: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    try { await setupOwner(f); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="min-h-dvh grid place-items-center p-4">
      <Card className="w-full max-w-sm">
        <h1 className="text-xl font-bold mb-4">Owner setup (one time)</h1>
        <form onSubmit={submit} className="space-y-3">
          <Input placeholder="Owner name" value={f.name} onChange={set("name")} />
          <Input inputMode="numeric" maxLength={10} placeholder="Mobile number" value={f.phone} onChange={set("phone")} />
          <Input type="password" placeholder="Password" value={f.password} onChange={set("password")} />
          <Input type="password" placeholder="Setup key" value={f.setupKey} onChange={set("setupKey")} />
          <Err msg={err} />
          <Btn className="w-full">Create owner</Btn>
        </form>
      </Card>
    </div>
  );
}
