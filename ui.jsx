const colors = {
  waiting: "bg-amber-500/20 text-amber-300",
  in_consult: "bg-sky-500/20 text-sky-300",
  done: "bg-emerald-500/20 text-emerald-300",
  skipped: "bg-slate-500/20 text-slate-300",
  cancelled: "bg-rose-500/20 text-rose-300",
};
export const Badge = ({ s }) => (
  <span className={`px-2 py-0.5 rounded-full text-xs whitespace-nowrap ${colors[s]}`}>{s.replace("_", " ")}</span>
);

export const Btn = ({ className = "", tone = "green", ...p }) => (
  <button
    {...p}
    className={`min-h-11 px-4 rounded-xl font-medium active:scale-95 transition disabled:opacity-50 ${
      tone === "red" ? "bg-rose-600 hover:bg-rose-500" : tone === "gray" ? "bg-slate-700 hover:bg-slate-600" : "bg-emerald-600 hover:bg-emerald-500"
    } ${className}`}
  />
);

export const Input = (p) => (
  <input {...p} className="w-full min-h-11 px-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-500 outline-none" />
);

export const Card = ({ title, children, className = "" }) => (
  <section className={`rounded-2xl bg-slate-900 border border-slate-800 p-4 ${className}`}>
    {title && <h2 className="font-semibold mb-3">{title}</h2>}
    {children}
  </section>
);

export const Err = ({ msg }) => (msg ? <p className="text-sm text-rose-400">{msg}</p> : null);
export const Loading = () => <p className="p-6 text-slate-400">Loading…</p>;
