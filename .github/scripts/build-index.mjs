// Builds site/index.html for GitHub Pages from the Playwright reports in site/<target>/.
// Each report folder has results.json (Playwright JSON reporter).
import fs from 'node:fs';
import path from 'node:path';

const siteDir = process.argv[2] ?? 'site';
const runUrl = process.env.RUN_URL ?? '#';
const targets = [
  { key: 'prod', name: 'Production', url: 'https://lifehacksoftware.com' },
  { key: 'staging', name: 'Staging', url: 'https://staging.lifehacksoftware.com' },
];

const fmtDate = (iso) =>
  new Intl.DateTimeFormat('bg-BG', {
    timeZone: 'Europe/Sofia', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
const fmtDuration = (ms) => {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)} мин ${s % 60} сек` : `${s} сек`;
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function card(t) {
  const dir = path.join(siteDir, t.key);
  const file = path.join(dir, 'results.json');
  if (!fs.existsSync(file) && fs.existsSync(path.join(dir, 'index.html'))) {
    return `<article class="card"><header><h2>${t.name}</h2><span class="badge none">Без обобщение</span></header>
      <a class="site" href="${t.url}">${t.url.replace('https://', '')}</a>
      <p class="muted">Отчетът е от по-стара версия на тестовете.</p>
      <div class="actions"><a class="btn" href="${t.key}/index.html">Пълен отчет</a></div></article>`;
  }
  if (!fs.existsSync(file)) {
    return `<article class="card empty"><header><h2>${t.name}</h2><span class="badge none">Няма отчет</span></header>
      <p class="muted">Още няма пускане за този сайт.</p></article>`;
  }
  const r = JSON.parse(fs.readFileSync(file, 'utf8'));
  const st = r.stats ?? {};
  const passed = st.expected ?? 0, failed = st.unexpected ?? 0, flaky = st.flaky ?? 0, skipped = st.skipped ?? 0;
  const status = failed > 0 ? ['fail', 'Има грешки'] : flaky > 0 ? ['flaky', 'Минава, с нестабилни'] : ['pass', 'Всичко минава'];
  const meta = fs.existsSync(path.join(dir, 'run.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'run.json'), 'utf8')) : {};
  return `<article class="card ${status[0]}">
    <header><h2>${t.name}</h2><span class="badge ${status[0]}">${status[1]}</span></header>
    <a class="site" href="${t.url}">${t.url.replace('https://', '')}</a>
    <dl class="stats">
      <div><dt>Минали</dt><dd class="ok">${passed}</dd></div>
      <div><dt>Паднали</dt><dd class="${failed ? 'bad' : ''}">${failed}</dd></div>
      <div><dt>Нестабилни</dt><dd class="${flaky ? 'warn' : ''}">${flaky}</dd></div>
      <div><dt>Пропуснати</dt><dd>${skipped}</dd></div>
    </dl>
    <p class="muted">${st.startTime ? esc(fmtDate(st.startTime)) : ''}${st.duration ? ' · ' + fmtDuration(st.duration) : ''}${meta.event ? ' · ' + esc(meta.event) : ''}</p>
    <div class="actions">
      <a class="btn" href="${t.key}/index.html">Пълен отчет</a>
      ${meta.runUrl ? `<a class="btn ghost" href="${esc(meta.runUrl)}">GitHub Actions</a>` : ''}
    </div>
  </article>`;
}

const html = `<!DOCTYPE html>
<html lang="bg">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>LifeHack E2E отчети</title>
<style>
  :root { --primary:#046bd2; --ok:#1a7f37; --bad:#cf222e; --warn:#9a6700; --text:#1f2328; --muted:#656d76; --border:#e0e0e0; --bg:#f6f8fa; }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color:var(--text); background:var(--bg); }
  .wrap { max-width: 920px; margin: 0 auto; padding: 32px 16px 48px; }
  h1 { font-size: 1.6rem; margin: 0 0 4px; }
  .sub { color: var(--muted); margin: 0 0 24px; }
  .grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
  .card { background:#fff; border:1px solid var(--border); border-top:4px solid var(--border); border-radius:12px; padding:18px; }
  .card.pass { border-top-color: var(--ok); } .card.fail { border-top-color: var(--bad); } .card.flaky { border-top-color: var(--warn); }
  .card header { display:flex; justify-content:space-between; align-items:center; gap:8px; }
  .card h2 { font-size:1.15rem; margin:0; }
  .badge { font-size:.78rem; font-weight:600; padding:4px 10px; border-radius:999px; white-space:nowrap; }
  .badge.pass { background:#dafbe1; color:var(--ok); } .badge.fail { background:#ffebe9; color:var(--bad); }
  .badge.flaky { background:#fff8c5; color:var(--warn); } .badge.none { background:#eee; color:var(--muted); }
  .site { display:inline-block; margin:6px 0 12px; color:var(--primary); font-size:.9rem; text-decoration:none; word-break:break-all; }
  .stats { display:grid; grid-template-columns: repeat(4, 1fr); gap:8px; margin:0 0 12px; }
  .stats div { background:var(--bg); border-radius:8px; padding:8px 6px; text-align:center; }
  dt { font-size:.72rem; color:var(--muted); } dd { margin:2px 0 0; font-size:1.35rem; font-weight:700; }
  dd.ok { color:var(--ok); } dd.bad { color:var(--bad); } dd.warn { color:var(--warn); }
  .muted { color:var(--muted); font-size:.85rem; margin:0 0 14px; }
  .actions { display:flex; gap:8px; flex-wrap:wrap; }
  .btn { display:inline-block; padding:9px 14px; border-radius:8px; background:var(--primary); color:#fff; text-decoration:none; font-weight:600; font-size:.9rem; }
  .btn.ghost { background:transparent; color:var(--primary); border:1px solid var(--primary); }
  footer { margin-top:28px; color:var(--muted); font-size:.85rem; }
  footer a { color:var(--primary); }
  @media (max-width: 420px) { .stats { grid-template-columns: repeat(2, 1fr); } }
</style>
</head>
<body>
<main class="wrap">
  <h1>LifeHack E2E отчети</h1>
  <p class="sub">Автоматизирани тестове на lifehacksoftware.com с Playwright</p>
  <section class="grid">
    ${targets.map(card).join('\n    ')}
  </section>
  <footer>
    Обновено: ${esc(fmtDate(new Date().toISOString()))} · <a href="${esc(runUrl)}">последно пускане</a> ·
    <a href="https://github.com/nKashev/lifehack-e2e-tests">код на тестовете</a>
  </footer>
</main>
</body>
</html>
`;
fs.writeFileSync(path.join(siteDir, 'index.html'), html);
console.log('index.html written');
