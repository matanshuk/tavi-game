// B-24: tapping Play before the late bundle (practice worlds, bosses) has loaded must show the loading screen at once,
// ignore a second tap, then start the run. Serves the repo root over http and holds back tavi-late.js for 2 s.
// Usage: node tests/browser/loadTap.js
require('./guard'); // hard timeout: a hang fails fast and says which step
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? 'index.html' : u);
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const send = () => { r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); };
  if (/tavi-late\.js$/.test(f)) setTimeout(send, 2000); else send();
});
(async () => {
  await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(), errs = [], bad = [];
  const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { localStorage.setItem('tavi-ch1', JSON.stringify({ input: 'demo', tier: 1, onb: true, tips: { off: 1 } })); });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://localhost:' + srv.address().port + '/index.html');
  await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
  if (await p.evaluate(() => !!window.TAVI_LATE)) bad.push('the late bundle was already loaded: the test did not hold it back');
  await p.evaluate(() => { window.__t0 = performance.now(); __m.begin({ mode: 'practice', world: 'pop', src: 'random', quals: ['maj'], roots: 'all', len: 10, bpm: 100 }); });
  await p.waitForTimeout(100);
  const st = await p.evaluate(() => ({ boot: document.documentElement.classList.contains('boot'), vis: getComputedStyle(document.getElementById('boot')).display, ms: performance.now() - window.__t0 }));
  if (!st.boot || st.vis === 'none') bad.push('no loading screen within 100 ms of tapping Play (boot=' + st.boot + ', display=' + st.vis + ')');
  await p.evaluate(() => { __m.begin({ mode: 'place' }); });   // a second tap while loading
  await p.waitForFunction(() => !document.documentElement.classList.contains('boot'), null, { timeout: 15000 }).catch(async e => { console.log(await p.evaluate(() => JSON.stringify({boot: document.documentElement.className, late: !!window.TAVI_LATE, menu: document.getElementById('menu').hidden}))); throw e; });
  await p.waitForTimeout(500);
  const run = await p.evaluate(() => ({ mode: __m.G.mode, menu: document.getElementById('menu').hidden }));
  if (run.mode !== 'practice') bad.push('the second tap changed the run (mode ' + run.mode + ')');
  if (!run.menu) bad.push('the menu is still shown after the run started');
  await b.close(); srv.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  if (bad.length) { console.log('LOAD-TAP PROBLEMS:\n  ' + bad.join('\n  ')); process.exit(1); }
  console.log('loadTap ok: loading screen shown within 100 ms, second tap ignored, run started once the late bundle arrived, no page errors');
})();
