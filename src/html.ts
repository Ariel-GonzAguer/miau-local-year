import { CAT_SPRITE } from "./cat-sprite.js";
import { fmt } from "./wrapped.js";
import type { WrappedReport } from "./types.js";

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;");
}

export const HTML_STYLE = `
:root{--bg:#0c0c11;--card:#171720;--card2:#1f1f2b;--muted:#9aa0b4;--text:#f4f5f9;--accent:#ff4d5e;--green:#3ddc97;--cyan:#3bb9ff;--yellow:#ffd166;--line:#2b2b3a}
*{box-sizing:border-box}
body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--text);background:radial-gradient(circle at 15% -10%,#3a1018 0,var(--bg) 45%),var(--bg);line-height:1.45}
.wrap{max-width:1040px;margin:0 auto;padding:36px 20px 120px}
.hero{text-align:center;padding:28px 0 18px}
.kicker{text-transform:uppercase;letter-spacing:.22em;font-size:12px;color:var(--accent);font-weight:700}
h1{margin:6px 0 4px;font-size:clamp(44px,10vw,92px);line-height:.95;letter-spacing:-.04em;background:linear-gradient(120deg,#fff 20%,var(--accent));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{color:var(--muted);margin:6px 0 0}
.hero .by{margin-top:10px;font-size:13px;letter-spacing:.04em}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
footer a{color:var(--accent)}
.totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:26px 0}
.total{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px}
.total b{display:block;font-size:26px;letter-spacing:-.02em}
.total span{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.total.add b{color:var(--green)}.total.del b{color:var(--accent)}
h2{margin:30px 0 12px;font-size:18px;text-transform:uppercase;letter-spacing:.14em;color:var(--muted)}
.awards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.award{background:linear-gradient(160deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:16px;padding:16px}
.award h3{margin:0;font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:var(--muted)}
.award .value{font-size:20px;font-weight:700;margin:6px 0 2px;word-break:break-word}
.award .detail{font-size:12px;color:var(--muted);margin:0;word-break:break-word}
.repos{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}
.repo{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px}
.repo header{display:flex;justify-content:space-between;align-items:center;gap:10px}
.repo h3{margin:0;font-size:20px}
.pill{background:#2a1620;color:var(--accent);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;white-space:nowrap}
.bar{height:9px;background:#262633;border-radius:999px;margin:12px 0;overflow:hidden}
.bar span{display:block;height:100%;background:linear-gradient(90deg,var(--accent),#ff8a5c);border-radius:999px}
.stats{display:flex;gap:22px;margin:10px 0 14px}
.stats dt{font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em}
.stats dd{margin:0;font-weight:700;font-size:16px}
.add{color:var(--green)}.del{color:var(--accent)}
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.two-col h4{margin:0 0 6px;font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.1em}
ul{list-style:none;margin:0;padding:0}
li{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:3px 0;border-bottom:1px solid #23232f}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;word-break:break-all}
.muted{color:var(--muted);font-size:12px;margin:14px 0 0}
.lists{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
.panel{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px}
.panel li{font-size:13px;padding:5px 0}
.langbar{height:7px;border-radius:999px;background:linear-gradient(90deg,var(--cyan),#8a7dff);margin-top:4px}
footer{text-align:center;color:var(--muted);font-size:12px;margin-top:34px}
.cat-lane{position:fixed;bottom:6px;left:0;z-index:50;width:92px;height:76px;pointer-events:none;animation:cat-cross 48s linear infinite;will-change:transform}
.cat-shadow{position:absolute;left:10px;right:10px;bottom:4px;height:7px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.6),rgba(0,0,0,0));animation:cat-shadow .32s ease-in-out infinite alternate}
.cat-walk{position:absolute;left:6px;bottom:8px;width:80px;height:63px;transform-origin:center bottom;animation:cat-turn 48s linear infinite}
.cat-body{width:100%;height:100%;background-image:url("${CAT_SPRITE}");background-size:320px 63px;background-repeat:no-repeat;background-position:0 0;animation:cat-gait .64s steps(1,end) infinite,cat-bob .32s ease-in-out infinite alternate}
@keyframes cat-cross{0%{transform:translateX(0)}50%{transform:translateX(calc(100vw - 92px))}100%{transform:translateX(0)}}
@keyframes cat-turn{0%{transform:scaleX(0)}1.5%{transform:scaleX(1)}48.5%{transform:scaleX(1)}50%{transform:scaleX(0)}51.5%{transform:scaleX(-1)}98.5%{transform:scaleX(-1)}100%{transform:scaleX(0)}}
@keyframes cat-gait{0%,24.99%{background-position:0 0}25%,49.99%{background-position:-80px 0}50%,74.99%{background-position:-160px 0}75%,100%{background-position:-240px 0}}
@keyframes cat-bob{from{transform:translateY(0)}to{transform:translateY(-2px)}}
@keyframes cat-shadow{from{transform:scaleX(1);opacity:.7}to{transform:scaleX(.85);opacity:.45}}
@media(max-width:560px){.two-col{grid-template-columns:1fr}.stats{gap:14px}}
@media(prefers-reduced-motion:reduce){.cat-lane{display:none}}
@media print{body{background:#fff;color:#111}.card,.award,.panel{border-color:#ccc;background:#fff}.wrap{padding-bottom:36px}.cat-lane{display:none}}
`;

export function renderHtml(data: WrappedReport): string {
  const totals = data.totals;
  const maxCommits = Math.max(...data.repos.map((repo) => repo.commits)) || 1;
  const awardCards = data.awards
    .map(
      (award) =>
        `<article class="award"><h3>${esc(award.title)}</h3>` +
        `<p class="value">${esc(award.value)}</p>` +
        `<p class="detail">${esc(award.detail ?? "")}</p></article>`,
    )
    .join("");
  const repoCards = data.repos.map((repo) => {
    const percent = Math.round((repo.commits / maxCommits) * 100);
    const filesItems = repo.files
      .slice(0, 3)
      .map(
        (item) => `<li><code>${esc(item.name)}</code><span>${fmt(item.count)}×</span></li>`,
      )
      .join("");
    const langItems = repo.languages
      .slice(0, 3)
      .map((item) => `<li><span>${esc(item.name)}</span><span>+${fmt(item.lines)}</span></li>`)
      .join("");
    return (
      `<article class="card repo"><header><h3>${esc(repo.name)}</h3>` +
      `<span class="pill">${fmt(repo.commits)} commits</span></header>` +
      `<div class="bar"><span style="width:${percent}%"></span></div>` +
      `<dl class="stats">` +
      `<div><dt>Agregadas</dt><dd class="add">+${fmt(repo.additions)}</dd></div>` +
      `<div><dt>Borradas</dt><dd class="del">-${fmt(repo.deletions)}</dd></div>` +
      `</dl>` +
      `<div class="two-col">` +
      `<div><h4>Top archivos</h4><ul>${filesItems}</ul></div>` +
      `<div><h4>Lenguajes</h4><ul>${langItems}</ul></div>` +
      `</div>` +
      `<p class="muted">${esc(repo.first.date)} → ${esc(repo.last.date)} · ` +
      `pico ${esc(repo.busiest_day.date)} (${fmt(repo.busiest_day.commits)}) · ` +
      `hora ${String(repo.busiest_hour.hour).padStart(2, "0")}:00</p></article>`
    );
  });
  const topFiles = data.top_files
    .slice(0, 6)
    .map((item) => `<li><code>${esc(item.name)}</code><span>${fmt(item.count)}×</span></li>`)
    .join("");
  const maxLines = Math.max(1, data.languages[0]?.lines ?? 1);
  const languages = data.languages
    .slice(0, 6)
    .map(
      (item) =>
        `<li><span>${esc(item.name)}</span><span>+${fmt(item.lines)}</span>` +
        `<div class="langbar" style="width:${Math.max(4, Math.round((item.lines / maxLines) * 100))}%"></div></li>`,
    )
    .join("");
  const commitTypes = data.commit_types
    .slice(0, 6)
    .map((item) => `<li><span>${esc(item.name)}</span><span>${fmt(item.count)}</span></li>`)
    .join("");
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="author" content="Gato Rojo Lab">
<link rel="author" href="https://gatorojolab.com">
<title>miau-local-year ${esc(String(data.year))}</title>
<style>${HTML_STYLE}</style>
</head>
<body>
<main class="wrap">
  <section class="hero">
    <div class="kicker">miau-local-year</div>
    <h1>miau-local-year ${esc(String(data.year))}</h1>
    <p>${fmt(totals.commits)} commits en ${fmt(totals.repos)} repos · ${fmt(totals.active_days)} días activos</p>
    <p class="by">Creado por <a href="https://gatorojolab.com">Gato Rojo Lab</a></p>
  </section>
  <section class="totals">
    <div class="total"><b>${fmt(totals.commits)}</b><span>Commits</span></div>
    <div class="total add"><b>+${fmt(totals.additions)}</b><span>Líneas agregadas</span></div>
    <div class="total del"><b>-${fmt(totals.deletions)}</b><span>Líneas borradas</span></div>
    <div class="total"><b>${fmt(totals.repos)}</b><span>Repos</span></div>
    <div class="total"><b>${fmt(totals.authors)}</b><span>Autores</span></div>
  </section>
  <h2>Premios del año</h2>
  <section class="awards">${awardCards}</section>
  <h2>Repos</h2>
  <section class="repos">${repoCards.join("")}</section>
  <h2>Detalle</h2>
  <section class="lists">
    <div class="panel"><h4>Archivos más tocados</h4><ul>${topFiles}</ul></div>
    <div class="panel"><h4>Lenguajes</h4><ul>${languages}</ul></div>
    <div class="panel"><h4>Tipos de commit</h4><ul>${commitTypes}</ul></div>
  </section>
  <footer>Creado por <a href="https://gatorojolab.com">Gato Rojo Lab</a> · Generado con <code>miau-local-year</code> · ${esc(data.generated_at)}</footer>
</main>
<div class="cat-lane" aria-hidden="true">
  <div class="cat-shadow"></div>
  <div class="cat-walk"><div class="cat-body"></div></div>
</div>
</body>
</html>
`;
}
