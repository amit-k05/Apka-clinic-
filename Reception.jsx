import { useState } from "react";
import Shell from "../components/Shell";
import { Badge, Btn, Card, Err, Input, Loading } from "../components/ui";
import { useLive, useRun } from "../hooks";
import { api } from "../api";

const empty = { name: "", phone: "", address: "" };

export default function Reception() {
  const { data, reload } = useLive("/tokens/queue");
  const { err, run } = useRun(reload);
  const [f, setF] = useState(empty);
  const change = (id, status) => run(() => api(`/tokens/${id}`, { method: "PATCH", body: { status } }));

  const add = (e) => {
    e.preventDefault();
    run(async () => { await api("/tokens", { method: "POST", body: f }); setF(empty); });
  };

  return (
    <Shell title="Reception" wide>
      <div className="flex justify-end">
        <a href="/reception/tv" target="_blank" rel="noreferrer" className="min-h-11 px-4 rounded-xl bg-sky-700 hover:bg-sky-600 grid place-items-center font-medium">
          📺 Open TV board
        </a>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="New token" className="md:col-span-1 h-fit">
          <form onSubmit={add} className="space-y-3">
            <Input placeholder="Patient name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <Input inputMode="numeric" maxLength={10} placeholder="Mobile (optional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} />
            <Input placeholder="Address (optional)" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
            <Err msg={err} />
            <Btn className="w-full">Generate token</Btn>
          </form>
        </Card>

        <Card title="Today's queue" className="md:col-span-2">
          {!data ? <Loading /> : data.length === 0 ? <p className="text-sm text-slate-500">No tokens yet.</p> : (
            <ul className="divide-y divide-slate-800">
              {data.map((t) => (
                <li key={t._id} className="py-3 flex flex-wrap items-center gap-3">
                  <span className="text-2xl font-bold w-12 text-emerald-400">{t.number}</span>
                  <div className="flex-1 min-w-40">
                    <p>{t.patientName}</p>
                    <p className="text-xs text-slate-400">{t.patientPhone || "no mobile"}</p>
                    <p className="text-xs text-slate-500">{t.patientAddress || "no address"}</p>
                  </div>
                  <Badge s={t.status} />
                  {t.status === "waiting" && (
                    <div className="flex gap-2">
                      <Btn tone="gray" className="px-3 text-sm" onClick={() => change(t._id, "skipped")}>Skip</Btn>
                      <Btn tone="red" className="px-3 text-sm" onClick={() => change(t._id, "cancelled")}>Cancel</Btn>
                    </div>
                  )}
                  {(t.status === "skipped" || t.status === "cancelled") && (
                    <Btn className="px-3 text-sm" onClick={() => change(t._id, "waiting")}>
                      {t.status === "skipped" ? "Unskip" : "Restore"}
                    </Btn>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </Shell>
  );
}
