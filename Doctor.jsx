import Shell from "../components/Shell";
import { Badge, Btn, Card, Err, Loading } from "../components/ui";
import { useLive, useRun } from "../hooks";
import { api } from "../api";

export default function Doctor() {
  const { data, reload } = useLive("/tokens/queue");
  const { err, run } = useRun(reload);
  if (!data) return <Shell title="Doctor" wide><Loading /></Shell>;

  const current = data.find((t) => t.status === "in_consult");
  const waiting = data.filter((t) => t.status === "waiting");
  const mark = (id, status) => run(() => api(`/tokens/${id}`, { method: "PATCH", body: { status } }));

  return (
    <Shell title="Doctor" wide>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Now consulting">
          {current ? (
            <div className="text-center space-y-2">
              <p className="text-7xl font-bold text-sky-300">{current.number}</p>
              <p className="text-lg font-semibold">{current.patientName}</p>
              <p className="text-sm text-slate-300">📞 {current.patientPhone || "no mobile"}</p>
              <p className="text-sm text-slate-400">📍 {current.patientAddress || "no address"}</p>
              <div className="flex gap-2 justify-center pt-2">
                <Btn tone="gray" onClick={() => mark(current._id, "skipped")}>Skip</Btn>
              </div>
            </div>
          ) : (
            <p className="text-center text-slate-500 py-6">No patient in consultation</p>
          )}
          <Btn className="w-full min-h-16 text-xl mt-4" onClick={() => run(() => api("/tokens/next", { method: "POST" }))} disabled={!current && waiting.length === 0}>
            {current ? "Done → NEXT" : "Call NEXT"}
          </Btn>
          <Err msg={err} />
        </Card>

        <Card title={`Waiting (${waiting.length})`}>
          {waiting.length === 0 ? <p className="text-sm text-slate-500">Nobody waiting.</p> : (
            <ul className="divide-y divide-slate-800">
              {waiting.map((t) => (
                <li key={t._id} className="py-2 flex items-center gap-3">
                  <span className="text-xl font-bold w-10 text-amber-300">{t.number}</span>
                  <div className="flex-1 min-w-0">
                    <p>{t.patientName}</p>
                    <p className="text-xs text-slate-400">{t.patientPhone || "no mobile"}</p>
                    <p className="text-xs text-slate-500 truncate">{t.patientAddress || "no address"}</p>
                  </div>
                  <Badge s={t.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </Shell>
  );
}
