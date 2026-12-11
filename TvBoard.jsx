import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useLive } from "../hooks";

// Full-screen queue for the waiting-room TV: token number + name only (no phone / address)
export default function TvBoard() {
  const { data, reload } = useLive("/tokens/board");
  useEffect(() => { const i = setInterval(reload, 30000); return () => clearInterval(i); }, [reload]);

  const list = data || [];
  const current = list.find((t) => t.status === "in_consult");
  const waiting = list.filter((t) => t.status === "waiting");
  const fullscreen = () => document.documentElement.requestFullscreen?.().catch(() => {});

  return (
    <div className="min-h-dvh bg-slate-950 p-6 md:p-10 flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl md:text-5xl font-bold">Aapka Clinic</h1>
        <div className="flex gap-2 opacity-60 hover:opacity-100">
          <button onClick={fullscreen} className="min-h-11 px-4 rounded-xl bg-slate-800">Fullscreen</button>
          <Link to="/reception" className="min-h-11 px-4 rounded-xl bg-slate-800 grid place-items-center">Back</Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 flex-1">
        <section className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center grid place-content-center">
          <p className="text-2xl md:text-3xl text-slate-400 mb-4">Now serving</p>
          {current ? (
            <>
              <p className="text-[9rem] md:text-[14rem] leading-none font-extrabold text-sky-300">{current.number}</p>
              <p className="text-3xl md:text-5xl mt-4">{current.patientName}</p>
            </>
          ) : (
            <p className="text-4xl text-slate-500">—</p>
          )}
        </section>

        <section className="rounded-3xl bg-slate-900 border border-slate-800 p-8">
          <p className="text-2xl md:text-3xl text-slate-400 mb-4">Waiting ({waiting.length})</p>
          {waiting.length === 0 ? (
            <p className="text-3xl text-slate-500">Koi mareez wait mein nahi</p>
          ) : (
            <ul className="space-y-3">
              {waiting.slice(0, 8).map((t) => (
                <li key={t._id} className="flex items-center gap-6 text-3xl md:text-5xl">
                  <span className="font-bold text-amber-300 w-28 text-right">{t.number}</span>
                  <span className="truncate">{t.patientName}</span>
                </li>
              ))}
            </ul>
          )}
          {waiting.length > 8 && <p className="text-xl text-slate-500 mt-4">+ {waiting.length - 8} aur</p>}
        </section>
      </div>
    </div>
  );
}
