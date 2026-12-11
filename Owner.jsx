import { useState } from "react";
import Shell from "../components/Shell";
import { Badge, Btn, Card, Err, Input, Loading } from "../components/ui";
import { useLive, useRun } from "../hooks";
import { api } from "../api";
import { downloadCsv, printReport } from "../report";

const empty = { name: "", phone: "", password: "", role: "doctor" };

export default function Owner() {
  const stats = useLive("/tokens/stats");
  const staff = useLive("/staff");
  const { err, run } = useRun(staff.reload);
  const bk = useRun();
  const exportCsv = () => bk.run(async () => downloadCsv(await api("/tokens/export")));
  const exportPdf = () => bk.run(async () => {
    const w = window.open("", "_blank"); // must open inside the click, before awaiting (popup blockers)
    try { printReport(await api("/tokens/export"), w); } catch (e) { w?.close(); throw e; }
  });
  const [f, setF] = useState(empty);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = (e) => {
    e.preventDefault();
    run(async () => { await api("/staff", { method: "POST", body: f }); setF(empty); });
  };
  const s = stats.data;

  return (
    <Shell title="Owner" wide>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[["Total today", s?.total], ["Waiting", s?.byStatus.waiting], ["Done", s?.byStatus.done], ["Cancelled/Skipped", (s?.byStatus.cancelled || 0) + (s?.byStatus.skipped || 0)]].map(([l, v]) => (
          <Card key={l}>
            <p className="text-sm text-slate-400">{l}</p>
            <p className="text-3xl font-bold">{s ? v || 0 : "…"}</p>
          </Card>
        ))}
      </div>

      <Card title="Backup — last 30 days">
        <p className="text-sm text-slate-400 mb-3">Poora data ek file mein. PDF ke liye print screen mein "Save as PDF" chuno.</p>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={exportPdf}>⬇ Download PDF</Btn>
          <Btn tone="gray" onClick={exportCsv}>⬇ Download CSV</Btn>
        </div>
        <Err msg={bk.err} />
      </Card>

      {s && Object.keys(s.byDoctor).length > 0 && (
        <Card title="Patients seen by doctor (today)">
          {Object.entries(s.byDoctor).map(([n, c]) => (
            <p key={n} className="flex justify-between"><span>{n}</span><b>{c}</b></p>
          ))}
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Add staff account" className="h-fit">
          <form onSubmit={add} className="space-y-3">
            <Input placeholder="Full name" value={f.name} onChange={set("name")} />
            <Input inputMode="numeric" maxLength={10} placeholder="Mobile number" value={f.phone} onChange={set("phone")} />
            <Input type="password" placeholder="Temporary password" value={f.password} onChange={set("password")} />
            <select value={f.role} onChange={set("role")} className="w-full min-h-11 px-3 rounded-xl bg-slate-900 border border-slate-700">
              <option value="doctor">Doctor</option>
              <option value="reception">Reception</option>
            </select>
            <Err msg={err} />
            <Btn className="w-full">Create account</Btn>
          </form>
        </Card>

        <Card title="Staff">
          {!staff.data ? <Loading /> : staff.data.length === 0 ? <p className="text-sm text-slate-500">No staff yet.</p> : (
            <ul className="divide-y divide-slate-800">
              {staff.data.map((m) => (
                <li key={m._id} className="py-3 flex items-center gap-3">
                  <div className="flex-1">
                    <p>{m.name}</p>
                    <p className="text-xs text-slate-500">{m.role} · {m.phone}</p>
                  </div>
                  <Badge s={m.active ? "done" : "cancelled"} />
                  <Btn tone="gray" className="px-3 text-sm" onClick={() => run(() => api(`/staff/${m._id}`, { method: "PATCH", body: { active: !m.active } }))}>
                    {m.active ? "Disable" : "Enable"}
                  </Btn>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </Shell>
  );
}
