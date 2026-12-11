import { useAuth } from "../auth";

// wide=false → phone-style column (patient). wide=true → tablet/desktop width (staff).
export default function Shell({ title, wide, children }) {
  const { user, logout } = useAuth();
  const w = wide ? "max-w-5xl" : "max-w-md";
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 bg-slate-900/90 backdrop-blur border-b border-slate-800">
        <div className={`mx-auto flex items-center justify-between px-4 h-14 ${w}`}>
          <div>
            <p className="font-semibold leading-tight">Aapka Clinic</p>
            <p className="text-xs text-slate-400">{title} · {user.name}</p>
          </div>
          <button onClick={logout} className="text-sm text-slate-300 min-h-11 px-2">Logout</button>
        </div>
      </header>
      <main className={`mx-auto p-4 space-y-4 pb-10 ${w}`}>{children}</main>
    </div>
  );
}
