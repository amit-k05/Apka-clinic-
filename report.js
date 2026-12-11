// Owner backup helpers: last 30 days of tokens → CSV file or printable PDF report
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hm = (d) => (d ? new Date(d).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }) : "");
const stamp = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function downloadCsv(rows) {
  if (!rows.length) throw new Error("Abhi koi data nahi hai");
  const head = ["Date", "Token", "Name", "Mobile", "Address", "Status", "Doctor", "Called at", "Finished at"];
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((r) => [r.date, r.number, r.name, r.phone, r.address, r.status, r.doctor, hm(r.calledAt), hm(r.finishedAt)].map(q).join(","));
  const blob = new Blob(["\uFEFF" + [head.map(q).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" }); // BOM → Hindi names open correctly in Excel
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `aapka-clinic-backup-${stamp()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// Opens a clean report in the already-opened window and starts printing → choose "Save as PDF"
export function printReport(rows, w) {
  if (!w) throw new Error("Popup block ho gaya — is site ke liye popups allow karo");
  if (!rows.length) { w.close(); throw new Error("Abhi koi data nahi hai"); }
  const by = {};
  rows.forEach((r) => { by[r.status] = (by[r.status] || 0) + 1; });
  const summary = Object.entries(by).map(([k, v]) => `${esc(k.replace("_", " "))}: <b>${v}</b>`).join(" &nbsp;·&nbsp; ");
  const body = rows.map((r) => `<tr><td>${esc(r.date)}</td><td>${esc(r.number)}</td><td>${esc(r.name)}</td><td>${esc(r.phone)}</td><td>${esc(r.address)}</td><td>${esc(r.status)}</td><td>${esc(r.doctor)}</td><td>${hm(r.calledAt)}</td><td>${hm(r.finishedAt)}</td></tr>`).join("");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Aapka Clinic - ${stamp()}</title>
<style>@page{size:A4 landscape;margin:12mm}body{font:12px system-ui,sans-serif;color:#111}h1{font-size:20px;margin:0 0 4px}
.m{color:#555;margin-bottom:10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top}
th{background:#eee}tr{page-break-inside:avoid}thead{display:table-header-group}</style></head><body>
<h1>Aapka Clinic — Patient data report</h1>
<div class="m">${esc(rows[0].date)} to ${esc(rows[rows.length - 1].date)} · ${rows.length} tokens · generated ${stamp()}<br>${summary}</div>
<table><thead><tr><th>Date</th><th>Token</th><th>Name</th><th>Mobile</th><th>Address</th><th>Status</th><th>Doctor</th><th>Called</th><th>Done</th></tr></thead><tbody>${body}</tbody></table></body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 500);
}
