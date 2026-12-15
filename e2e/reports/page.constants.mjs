export const STYLES = `
:root{--navy:#002856;--blue:#0a67b8;--orange:#ff6b00;--bg:#f7f3ec;--card:#fff;--line:#e6e0d4;--ok:#1a7f4b;--bad:#c62828;--warn:#b26a00;--muted:#5b6678}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--navy);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
header{background:var(--navy);color:#fff;padding:28px 20px}
header .in,main{max-width:960px;margin:0 auto}
header h1{margin:0;font-size:26px;letter-spacing:.2px}
header p{margin:4px 0 0;color:#c9d6ea}
header b{color:var(--orange)}
main{padding:24px 20px 56px}
h2{font-size:14px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:32px 0 12px}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px;text-decoration:none;color:inherit;display:block;transition:box-shadow .15s,transform .15s}
a.card:hover{box-shadow:0 6px 18px rgba(0,40,86,.12);transform:translateY(-1px)}
.card .t{font-weight:600}
.card .s{color:var(--muted);font-size:14px;margin-top:4px}
.stat{font-size:34px;font-weight:700;line-height:1}
.stat small{display:block;font-size:13px;font-weight:500;color:var(--muted);margin-top:6px}
.ok{color:var(--ok)}.bad{color:var(--bad)}.warn{color:var(--warn)}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden}
th,td{text-align:left;padding:12px 16px;border-bottom:1px solid var(--line);font-size:15px}
th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);background:#fbf9f5}
tr:last-child td{border-bottom:0}
td a{color:var(--blue);font-weight:600;text-decoration:none}
td a:hover{text-decoration:underline}
.badge{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:700}
.badge.ok{background:#e3f4ea}.badge.bad{background:#fde7e7}.badge.warn{background:#fff1dc}
code{background:#eef2f8;border-radius:6px;padding:1px 6px;font-size:13px}
footer{color:var(--muted);font-size:13px;text-align:center;padding-bottom:32px}
`;

export const BRAND = "CONVET";
