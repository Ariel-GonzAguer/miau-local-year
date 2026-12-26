import { CAT_FRONT_SVG, CAT_SCRIPT } from "./cat-front.js";
import { MEOW_SOUND } from "./cat-sound.js";
import { CAT_SPRITE } from "./cat-sprite.js";
import { fmt } from "./wrapped.js";
import type { WrappedReport } from "./types.js";

export const CSP =
  "default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;");
}

export const HTML_STYLE = `
:root{--bg:#0c0c11;--card:#171720;--card2:#1f1f2b;--muted:#a7adc0;--text:#f4f5f9;--accent:#ff5d6d;--green:#3ddc97;--cyan:#3bb9ff;--yellow:#ffd166;--line:#2b2b3a}
*{box-sizing:border-box}
html{color-scheme:dark}
body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--text);background:radial-gradient(circle at 15% -10%,#3a1018 0,var(--bg) 45%),var(--bg);line-height:1.45}
.wrap{max-width:1040px;margin:0 auto;padding:36px 20px 120px}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.skip-link{position:fixed;top:-70px;left:12px;z-index:100;background:#fff;color:#141018;padding:8px 14px;border-radius:10px;font-weight:700;transition:top .15s}
.skip-link:focus{top:12px}
:focus-visible{outline:2px solid var(--cyan);outline-offset:3px}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
footer a{color:var(--accent)}
.hero{text-align:center;padding:28px 0 18px}
.kicker{text-transform:uppercase;letter-spacing:.22em;font-size:12px;color:var(--accent);font-weight:700}
h1{margin:6px 0 4px;font-size:clamp(44px,10vw,92px);line-height:.95;letter-spacing:-.04em;background:linear-gradient(120deg,#fff 20%,var(--accent));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{color:var(--muted);margin:6px 0 0}
.hero .by{margin-top:10px;font-size:13px;letter-spacing:.04em}
.totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:26px 0}
.total{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;display:flex;flex-direction:column-reverse}
.total dd{margin:0;font-size:26px;font-weight:700;letter-spacing:-.02em}
.total dt{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.total.add dd{color:var(--green)}.total.del dd{color:var(--accent)}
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
.panel h3{margin:0 0 8px;font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.1em}
.panel li{font-size:13px;padding:5px 0}
.langbar{height:7px;border-radius:999px;background:linear-gradient(90deg,var(--cyan),#8a7dff);margin-top:4px}
footer{text-align:center;color:var(--muted);font-size:12px;margin-top:34px}
footer p{margin:4px 0}
.cat-lane{position:fixed;bottom:6px;left:0;z-index:50;width:92px;height:78px;pointer-events:none;animation:cat-cross 48s linear infinite;will-change:transform}
.cat-button{position:absolute;inset:0;display:block;width:100%;height:100%;padding:0;border:0;border-radius:16px;background:transparent;color:inherit;font:inherit;cursor:pointer;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.cat-button:focus-visible{outline:2px solid var(--cyan);outline-offset:3px}
.cat-shadow{position:absolute;left:10px;right:10px;bottom:4px;height:7px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.6),rgba(0,0,0,0));animation:cat-shadow .32s ease-in-out infinite alternate}
.cat-walk{position:absolute;left:6px;bottom:8px;width:80px;height:63px;transform-origin:center bottom;animation:cat-turn 48s linear infinite}
.cat-body{display:block;width:100%;height:100%;background-image:url("${CAT_SPRITE}");background-size:320px 63px;background-repeat:no-repeat;background-position:0 0;animation:cat-gait .64s steps(1,end) infinite,cat-bob .32s ease-in-out infinite alternate}
.cat-front{position:absolute;left:6px;bottom:5px;width:80px;height:67px;display:none}
.cat-front svg{display:block;width:100%;height:100%}
.cat-front .cat-tail{transform-origin:73px 66px}
.cat-bubble{position:absolute;left:50%;bottom:82px;padding:5px 12px;border-radius:14px;background:#fffdf7;color:#1b1215;font-weight:800;font-size:13px;letter-spacing:.02em;box-shadow:0 4px 14px rgba(0,0,0,.35);opacity:0;transform:translate(-50%,6px) scale(.85);transition:opacity .18s ease,transform .18s ease;pointer-events:none;white-space:nowrap}
.cat-bubble::after{content:"";position:absolute;left:50%;top:100%;transform:translateX(-50%);border:6px solid transparent;border-top-color:#fffdf7;border-bottom:0}
.cat-lane.is-greeting{animation-play-state:paused}
.cat-lane.is-greeting .cat-walk{visibility:hidden;animation-play-state:paused}
.cat-lane.is-greeting .cat-front{display:block}
.cat-lane.is-greeting .cat-front svg{animation:cat-greet .55s cubic-bezier(.2,.8,.3,1.2)}
.cat-lane.is-greeting .cat-front .cat-tail{animation:cat-tail-sway .5s ease-in-out infinite alternate}
.cat-lane.is-greeting .cat-shadow{animation:none;opacity:.55;transform:scaleX(.9)}
.cat-lane.is-greeting .cat-bubble{opacity:1;transform:translate(-50%,0) scale(1)}
@keyframes cat-cross{0%{transform:translateX(0)}50%{transform:translateX(calc(100vw - 92px))}100%{transform:translateX(0)}}
@keyframes cat-turn{0%{transform:scaleX(0)}1.5%{transform:scaleX(1)}48.5%{transform:scaleX(1)}50%{transform:scaleX(0)}51.5%{transform:scaleX(-1)}98.5%{transform:scaleX(-1)}100%{transform:scaleX(0)}}
@keyframes cat-gait{0%,24.99%{background-position:0 0}25%,49.99%{background-position:-80px 0}50%,74.99%{background-position:-160px 0}75%,100%{background-position:-240px 0}}
@keyframes cat-bob{from{transform:translateY(0)}to{transform:translateY(-2px)}}
@keyframes cat-shadow{from{transform:scaleX(1);opacity:.7}to{transform:scaleX(.85);opacity:.45}}
@keyframes cat-greet{0%{transform:translateY(0) scale(.88)}45%{transform:translateY(-5px) scale(1.03)}100%{transform:translateY(0) scale(1)}}
@keyframes cat-tail-sway{from{transform:rotate(-4deg)}to{transform:rotate(6deg)}}
@media(max-width:560px){.two-col{grid-template-columns:1fr}.stats{gap:14px}}
@media(prefers-reduced-motion:reduce){.cat-lane{animation:none;left:20px}.cat-walk,.cat-body,.cat-shadow,.cat-front svg,.cat-front .cat-tail{animation:none}.cat-bubble{transition:none}}
@media(forced-colors:active){h1{background:none;color:CanvasText}.cat-button:focus-visible{outline:3px solid Highlight}}
@media print{body{background:#fff;color:#111}.wrap{padding-bottom:36px}.card,.award,.panel{border-color:#ccc;background:#fff}.cat-lane,.skip-link{display:none}}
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
  const repoCards = data.repos.map((repo, index) => {
    const headingId = `repo-${index}`;
    const percent = Math.round((repo.commits / maxCommits) * 100);
    const filesItems = repo.files
      .slice(0, 3)
      .map(
        (item) =>
          `<li><code>${esc(item.name)}</code>` +
          `<span aria-hidden="true">${fmt(item.count)}×</span>` +
          `<span class="sr-only">${fmt(item.count)} cambios</span></li>`,
      )
      .join("");
    const langItems = repo.languages
      .slice(0, 3)
      .map(
        (item) =>
          `<li><span>${esc(item.name)}</span>` +
          `<span aria-hidden="true">+${fmt(item.lines)}</span>` +
          `<span class="sr-only">${fmt(item.lines)} líneas agregadas</span></li>`,
      )
      .join("");
    return (
      `<article class="card repo" aria-labelledby="${headingId}">` +
      `<header><h3 id="${headingId}">${esc(repo.name)}</h3>` +
      `<span class="pill">${fmt(repo.commits)} commits</span></header>` +
      `<div class="bar" aria-hidden="true"><span style="width:${percent}%"></span></div>` +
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
    .map(
      (item) =>
        `<li><code>${esc(item.name)}</code>` +
        `<span aria-hidden="true">${fmt(item.count)}×</span>` +
        `<span class="sr-only">${fmt(item.count)} cambios</span></li>`,
    )
    .join("");
  const maxLines = Math.max(1, data.languages[0]?.lines ?? 1);
  const languages = data.languages
    .slice(0, 6)
    .map(
      (item) =>
        `<li><span>${esc(item.name)}</span>` +
        `<span aria-hidden="true">+${fmt(item.lines)}</span>` +
        `<span class="sr-only">${fmt(item.lines)} líneas agregadas</span>` +
        `<div class="langbar" aria-hidden="true" style="width:${Math.max(4, Math.round((item.lines / maxLines) * 100))}%"></div></li>`,
    )
    .join("");
  const commitTypes = data.commit_types
    .slice(0, 6)
    .map(
      (item) =>
        `<li><span>${esc(item.name)}</span>` +
        `<span aria-hidden="true">${fmt(item.count)}</span>` +
        `<span class="sr-only">${fmt(item.count)} commits</span></li>`,
    )
    .join("");
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="author" content="Gato Rojo Lab">
<link rel="author" href="https://gatorojolab.com">
<title>miau-local-year ${esc(String(data.year))}</title>
<style>${HTML_STYLE}</style>
</head>
<body>
<a class="skip-link" href="#contenido">Saltar al contenido</a>
<div class="wrap">
  <header class="hero">
    <p class="kicker">miau-local-year</p>
    <h1>miau-local-year ${esc(String(data.year))}</h1>
    <p>${fmt(totals.commits)} commits en ${fmt(totals.repos)} repos · ${fmt(totals.active_days)} días activos</p>
    <p class="by">Creado por <a href="https://gatorojolab.com">Gato Rojo Lab</a></p>
  </header>
  <main id="contenido">
    <section aria-label="Totales del año">
      <dl class="totals">
        <div class="total"><dt>Commits</dt><dd>${fmt(totals.commits)}</dd></div>
        <div class="total add"><dt>Líneas agregadas</dt><dd>+${fmt(totals.additions)}</dd></div>
        <div class="total del"><dt>Líneas borradas</dt><dd>-${fmt(totals.deletions)}</dd></div>
        <div class="total"><dt>Repos</dt><dd>${fmt(totals.repos)}</dd></div>
        <div class="total"><dt>Autores</dt><dd>${fmt(totals.authors)}</dd></div>
      </dl>
    </section>
    <section aria-labelledby="titulo-premios">
      <h2 id="titulo-premios">Premios del año</h2>
      <div class="awards">${awardCards}</div>
    </section>
    <section aria-labelledby="titulo-repos">
      <h2 id="titulo-repos">Repos</h2>
      <div class="repos">${repoCards.join("")}</div>
    </section>
    <section aria-labelledby="titulo-detalle">
      <h2 id="titulo-detalle">Detalle</h2>
      <div class="lists">
        <div class="panel"><h3>Archivos más tocados</h3><ul>${topFiles}</ul></div>
        <div class="panel"><h3>Lenguajes</h3><ul>${languages}</ul></div>
        <div class="panel"><h3>Tipos de commit</h3><ul>${commitTypes}</ul></div>
      </div>
    </section>
  </main>
  <footer>
    <p>Creado por <a href="https://gatorojolab.com">Gato Rojo Lab</a> · Generado con <code>miau-local-year</code> · ${esc(data.generated_at)}</p>
    <p class="credits">Maullido: <a href="https://commons.wikimedia.org/wiki/File:Meow.ogg" rel="noopener noreferrer" target="_blank">Meow.ogg</a> de Dan Crosby (<a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener noreferrer" target="_blank">CC BY-SA 3.0</a>) · Gato ASCII: <a href="https://www.asciiart.eu/art/8c5113000921d06a" rel="noopener noreferrer" target="_blank">Hayley Jane Wakenshaw (Flump)</a></p>
  </footer>
</div>
<div class="cat-lane" id="cat-lane">
  <button type="button" class="cat-button" id="cat-button" aria-label="Gato caminando. Presioná para escucharlo decir miau.">
    <span class="cat-shadow" aria-hidden="true"></span>
    <span class="cat-walk" aria-hidden="true"><span class="cat-body"></span></span>
    <span class="cat-front" aria-hidden="true">${CAT_FRONT_SVG}</span>
  </button>
  <span class="cat-bubble" id="cat-bubble" role="status" aria-live="polite" aria-atomic="true"></span>
</div>
<audio id="cat-meow" preload="auto" src="${MEOW_SOUND}" aria-hidden="true"></audio>
<script>${CAT_SCRIPT}</script>
</body>
</html>
`;
}
