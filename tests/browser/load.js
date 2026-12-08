// Load-time measurement (not part of npm test: numbers vary by machine). Serves the repo root like GitHub Pages
// (gzip, ETag, max-age 600) and throttles to Fast 4G (DevTools "Fast 4G": 9 Mbit/s down, 1.5 up, 150 ms).
// Usage: node tests/browser/load.js [dir=.] [runs=3]     prints first visit (empty cache) and repeat visit, median of runs.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), runs = +process.argv[3] || 3;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const raw = fs.readFileSync(f), etag = '"' + crypto.createHash('md5').update(raw).digest('hex') + '"';
  const h = { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', ETag: etag, 'Cache-Control': 'max-age=600' };
  if (q.headers['if-none-match'] === etag) { r.writeHead(304, h); return r.end(); }
  if (/html|javascript|json/.test(h['Content-Type'])) { h['Content-Encoding'] = 'gzip'; r.writeHead(200, h); return r.end(zlib.gzipSync(raw)); }
  r.writeHead(200, h); r.end(raw);
});
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(), res = { first: [], repeat: [], paint: [], bytes: 0 };
  for (let i = 0; i < runs; i++) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
    let bytes = 0; cdp.on('Network.loadingFinished', e => bytes += e.encodedDataLength);
    for (const kind of ['first', 'repeat']) {
      bytes = 0; const t0 = Date.now();
      await p.goto(url, { waitUntil: 'commit' });
      await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 60000, polling: 20 });
      res[kind].push(Date.now() - t0);
      if (kind === 'first') { res.bytes = bytes; res.paint.push(await p.evaluate(() => Math.round((performance.getEntriesByName('first-paint')[0] || {}).startTime))); }
      if (kind === 'first') await p.waitForTimeout(500);
    }
    await ctx.close();
  }
  console.log('Fast 4G, ' + runs + ' runs, median: first paint ' + med(res.paint) + ' ms, first visit menu ' + med(res.first) + ' ms (' + (res.bytes / 1024 | 0) + ' KB transferred), repeat visit menu ' + med(res.repeat) + ' ms');
  console.log('all first:', res.first.join(' '), '| all repeat:', res.repeat.join(' '));
  await b.close(); srv.close();
})();
