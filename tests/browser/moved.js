// B-1152: the old GitHub Pages address sends players to tavichords.com, and never strands progress. Both addresses are served from this folder (no network).
//  a new visitor and a signed-in player at the old address are sent on, with the ?query and #hash kept; a guest with saved progress stays; the new address never redirects
// Usage: node tests/browser/moved.js
require('./guard');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), OLD = 'https://matanshuk.github.io/tavi-game/', NEW = 'https://tavichords.com/';
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const fails = [];
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg); };
async function visit(b, url, store) {
  const ctx = await b.newContext();
  await ctx.route(/^https:\/\//, r => {
    const u = r.request().url(), base = [OLD, NEW].find(x => u.startsWith(x));
    if (!base) return r.abort();// Supabase and the rest: no network in the tests
    const f = path.join(ROOT, new URL(u).pathname.slice(new URL(base).pathname.length) || 'index.html');
    return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPE[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' });
  });
  const p = await ctx.newPage();
  if (store) await p.addInitScript(s => { if (location.hostname == 'matanshuk.github.io') for (const k in s) localStorage.setItem(k, s[k]); }, store);
  await p.goto(url).catch(e => { if (!/interrupted|ERR_ABORTED/.test(String(e))) throw e; });
  await p.waitForFunction(() => window.__m, null, { timeout: 30000 });
  const at = p.url(); await ctx.close(); return at;
}
(async () => {
  const b = await chromium.launch();
  let at = await visit(b, OLD); ok(at === NEW, 'a new visitor at the old address lands on the new one: ' + at);
  at = await visit(b, OLD + '?paytest=1'); ok(at === NEW + '?paytest=1', 'the ?query is kept: ' + at);
  at = await visit(b, OLD, { 'tavi-ch1-prog': '{"tot":9}', 'tavi-owner': 'u1' }); ok(at === NEW, 'a signed-in player is sent on (the account holds the progress): ' + at);
  at = await visit(b, OLD, { 'tavi-ch1-prog': '{"tot":9}' }); ok(at === OLD, 'a guest with progress stays at the old address: ' + at);
  at = await visit(b, NEW, null); ok(at === NEW, 'the new address does not redirect: ' + at);
  await b.close();
  if (fails.length) { console.log('\nMOVED FAILED: ' + fails.length); process.exit(1); }
  console.log('\nmoved OK');
})().catch(e => { console.error(e); process.exit(1); });
