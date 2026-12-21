// Takes a snapshot of the real website and writes it as a Claude Design canvas.
//
//   npm run snapshot
//
// 1. Serves site/ on a local port and opens it in headless Chrome.
// 2. For each screen (Standings, Segments, Events, each player panel tab, Rules, Schedule) copies the page's
//    real HTML, with real data, at phone (390px) and desktop (1280px) widths.
// 3. Writes one .dc.html artboard per screen and width, plus canvas.json, to
//    league/site-canvas/project/ (git ignores league/: it holds team names).
//
// Settings come from league/site-canvas/config.json: season, and the canvas's
// uploaded copies of tokens.css and style.css (/_blob/... urls), and of site images
// ("assets": { "masters.svg": "/_blob/..." }).
// If project/canvas.json is already there (pulled from the canvas), frames keep
// their places and every note and other key is kept.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync, mkdtempSync, rmSync, createReadStream } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'site');
const home = join(root, 'league', 'site-canvas');
const out = join(home, 'project');
const config = JSON.parse(readFileSync(join(home, 'config.json'), 'utf8'));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const widths = [{ key: 'Phone', w: 390, screenH: 844 }, { key: 'Desktop', w: 1280, screenH: 900 }];
const screens = [
  { key: 'Standings', hash: 'standings' },
  { key: 'Segments', hash: 'segments' },
  { key: 'Events', hash: 'events' },
  { key: 'PlayerPanel', hash: 'standings', panel: true, title: 'Player panel' },
  // The panel's other tabs. 'tab' is the tab to open before copying.
  { key: 'PlayerPanelResults', hash: 'standings', panel: true, tab: 'Results', title: 'Player panel, Results' },
  { key: 'PlayerPanelBonus', hash: 'standings', panel: true, tab: 'Bonus', title: 'Player panel, Bonus' },
  // 'ready': wait for this to appear (Lineups and Stats load their own data).
  { key: 'PlayerPanelLineups', hash: 'standings', panel: true, tab: 'Lineups', ready: '.lineup-title', title: 'Player panel, Lineups' },
  { key: 'PlayerPanelStats', hash: 'standings', panel: true, tab: 'Stats', ready: '[aria-label="Stats"] .stat-cards', title: 'Player panel, Stats' },
  { key: 'Rules', hash: 'rules' },
  { key: 'Schedule', hash: 'schedule' },
];
const fileFor = (wd, s) => (wd.key === 'Phone' && s.key === 'Standings' ? 'Main.dc.html' : `${wd.key}-${s.key}.dc.html`);

// ---- local web server for site/ --------------------------------------------------
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = join(site, p);
  if (!f.startsWith(site) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' });
  createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/${config.season}/index.html`;

// ---- headless Chrome over the DevTools protocol ----------------------------------
const profile = mkdtempSync(join(tmpdir(), 'snap-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((resolve, reject) => {
  let buf = '';
  chrome.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) resolve(m[1]); });
  chrome.on('exit', () => reject(new Error('Chrome closed before it started')));
  setTimeout(() => reject(new Error('Chrome did not start')), 20000);
});
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let nextId = 0; const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++nextId; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params, sessionId }));
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const run = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const settled = `new Promise((done) => {
  let last = '', same = 0;
  const t = setInterval(() => {
    const h = document.body.innerHTML;
    const ready = document.querySelector('main')?.children.length && !document.querySelector('main [role=status]');
    if (h === last && ready) { if (++same >= 4) { clearInterval(t); done(true); } }
    else { same = 0; last = h; }
  }, 250);
  setTimeout(() => { clearInterval(t); done(false); }, 20000);
})`;

// ---- capture --------------------------------------------------------------------
const clean = (html) => html
  .replace(/<noscript>[\s\S]*?<\/noscript>/g, '')
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/\{\{/g, '&#123;&#123;')
  // Site images (../assets/x.svg) point at the canvas's uploaded copies, listed in config.assets.
  .replace(/(?:\.\.\/)?assets\/([\w.-]+)/g, (m, name) => config.assets?.[name] ?? m)
  .trim();

const shots = [];
try {
  for (const wd of widths) {
    await send('Emulation.setDeviceMetricsOverride', { width: wd.w, height: wd.screenH, deviceScaleFactor: 1, mobile: wd.w < 601 }, sessionId);
    for (const s of screens) {
      await send('Page.navigate', { url: 'about:blank' }, sessionId);
      await send('Page.navigate', { url: `${base}#${s.hash}` }, sessionId);
      if (!(await run(settled))) throw new Error(`${s.key} did not finish loading`);
      if (s.panel) {
        await run(`document.querySelector('.row-open').click()`);
        await run(`new Promise((r) => setTimeout(r, 600))`);
        if (s.tab) await run(`[...document.querySelectorAll('.sheet-nav [role=tab]')].find((t) => t.textContent === ${JSON.stringify(s.tab)}).click()`);
        if (s.ready && !(await run(`new Promise((done) => { const t0 = Date.now(); const t = setInterval(() => {
          if (document.querySelector(${JSON.stringify(s.ready)})) { clearInterval(t); setTimeout(() => done(true), 300); }
          else if (Date.now() - t0 > 15000) { clearInterval(t); done(false); } }, 200); })`))) throw new Error(`${s.key} did not finish loading`);
      }
      const got = await run(`(() => {
        document.querySelectorAll('select').forEach((x) => x.options[x.selectedIndex]?.setAttribute('selected', ''));
        const dialog = document.querySelector('dialog.sheet');
        const panel = dialog && dialog.open ? dialog.outerHTML : '';
        if (dialog) dialog.remove();
        return { page: document.body.innerHTML, panel, height: document.documentElement.scrollHeight };
      })()`);
      if (s.panel && !got.panel) throw new Error('The player panel did not open');
      shots.push({ wd, s, ...got });
      console.log(`captured ${wd.key} ${s.key}`);
    }
  }
} finally {
  ws.close(); server.close();
  await new Promise((r) => { chrome.once('exit', r); chrome.kill(); });
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}

// ---- write artboards ------------------------------------------------------------
mkdirSync(out, { recursive: true });
const boardsNow = {};
for (const { wd, s, page, panel, height } of shots) {
  const file = fileFor(wd, s);
  const h = s.panel ? wd.screenH : Math.max(height, 200);
  const title = `${wd.key} · ${s.title || s.key}`;
  const overlay = s.panel
    ? `\n<div style="position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--scrim)">\n${
      clean(panel).replace('<dialog class="sheet"', '<dialog class="sheet" style="position: relative; animation: none"')}\n</div>`
    : '';
  const rootStyle = s.panel
    ? `position: relative; width: ${wd.w}px; height: ${h}px; overflow: hidden`
    : `width: ${wd.w}px; min-height: ${h}px`;
  writeFileSync(join(out, file), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="${config.tokensCss}">
<link rel="stylesheet" href="${config.styleCss}">
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;family=Dancing+Script:wght@400&amp;display=swap">
<style>
body{margin:0}
</style>
</helmet>
<div class="t-body" style="${rootStyle}">
${clean(page)}${overlay}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${wd.w},"height":${h}}}'>
class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
</script>
</body>
</html>
`);
  boardsNow[file] = { w: wd.w, h, title };
}

// ---- canvas.json: keep what is there, add or resize our frames --------------------
const indexPath = join(out, 'canvas.json');
const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const index = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : {
  v: 3, createdOnFiles: { v: 1, at: now }, title: 'Fantasy Golf League site', launch: { view: 'canvas' },
  pages: [], boards: {}, order: [], notes: {}, designSystems: [],
};
const phoneRowH = Math.max(...shots.filter((x) => x.wd.key === 'Phone').map((x) => boardsNow[fileFor(x.wd, x.s)].h));
const rowY = { Phone: 0, Desktop: phoneRowH + 120 + 300 };
// A screen added to a canvas that already has frames goes in a new column to the right of
// everything, phone then desktop side by side, so it never covers a frame.
const firstRun = Object.keys(index.boards).length === 0;
let right = Math.max(0, ...Object.values(index.boards).map((f) => f.x + f.w + 80));
for (const s of screens) {
  for (const wd of widths) {
    const file = fileFor(wd, s);
    if (firstRun || index.boards[file]) continue;
    // Panel tabs go next to the panel's first screen: to its right on phones, below it on desktop.
    const panel = s.tab && index.boards[`${wd.key}-PlayerPanel.dc.html`];
    if (panel) {
      const n = screens.filter((x) => x.tab).indexOf(s) + 1;
      const spot = wd.key === 'Phone' ? { x: panel.x + n * (panel.w + 80), y: panel.y } : { x: panel.x, y: panel.y + n * (panel.h + 80) };
      const b = { ...spot, ...boardsNow[file] };
      const free = Object.values(index.boards).every((f) => b.x >= f.x + f.w || f.x >= b.x + b.w || b.y >= f.y + f.h || f.y >= b.y + b.h);
      if (free) { index.boards[file] = b; continue; }
    }
    index.boards[file] = { x: right, y: 0, ...boardsNow[file] };
    right += boardsNow[file].w + 80;
  }
}
for (const wd of widths) {
  screens.forEach((s, i) => {
    const file = fileFor(wd, s); const b = boardsNow[file];
    const had = index.boards[file];
    index.boards[file] = had ? { ...had, w: b.w, h: b.h } : { x: i * (wd.w + 80), y: rowY[wd.key], ...b };
    if (!index.order.includes(file)) index.order.push(file);
  });
  const id = `title-${wd.key.toLowerCase()}`;
  if (!index.notes[id]) {
    index.notes[id] = { x: 0, y: rowY[wd.key] - 300, text: `${wd.key} (${wd.w}px)`, kind: 'title1', maxW: screens.length * (wd.w + 80) - 80 };
  }
}
const ds = config.designSystem;
if (ds && !index.designSystems.some((d) => d.namespace === ds.namespace)) {
  index.designSystems.push({ ...ds, version: null, copiedAt: now });
}
writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');

// The canvas can't follow the stylesheet's relative image url, so its copy has the golfer built in.
const golfer = `data:image/svg+xml;base64,${readFileSync(join(root, 'site/assets/golfer.svg')).toString('base64')}`;
writeFileSync(join(home, 'style.css'), readFileSync(join(root, 'site/style.css'), 'utf8').replaceAll('assets/golfer.svg', golfer));
console.log(`wrote ${Object.keys(boardsNow).length} artboards and canvas.json to league/site-canvas/project/`);
