// iOS Safari shim (B-38) shared by the phone tests (phone.js, micCheck.js, visual.js m): makes a test browser behave like an iPhone where
// iPhone behaviour has broken us (B-36: navigator.audioSession 'playback' made Safari refuse the mic without a prompt) or likely will.
// RULE (CLAUDE.md section 3): every iPhone-only bug found on a real device gets a rule here and a test, in the same fix.
//
// What it copies (see install() below):
//  1. navigator.audioSession: getUserMedia is refused (NotAllowedError, no prompt) while its type is 'playback'.
//  2. getUserMedia only after a real tap (a trusted touch/click) on the page; el.click() from a script doesn't count.
//  3. AudioContext starts suspended, and resume() only works after a tap; an orientation change or the tab being hidden suspends it again.
//  4. No Permissions API for 'microphone' / 'midi' (query() rejects) and no navigator.requestMIDIAccess.
//  5b. App hidden then shown (switching apps in a home-screen app, B-41): hiding ends every mic track (iOS stops the mic in the background) and each
//      getUserMedia that gets through counts as a permission prompt (__ios.prompts). Tests hide/show with __ios.background() and __ios.foreground().
//  5. No keyboard: trusted key events never reach the page (iPhone has touch only). Set __ios.keys=true to let them through.
// A test's own audio (fake microphone) must use window.__RawAudioContext (not gated) and hand the stream over with __ios.stream=()=>stream.
// Use: const ios=require('./ios'); const b=await ios.launch(); const ctx=await b.newContext(ios.device(LAND)); await ctx.addInitScript(ios.install);
//      ... after page load: await ios.tap(page)  (the first tap, like a player's)       Engines: node tests/browser/phone.js webkit  (or ENGINE=webkit)
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium, webkit } = require('playwright');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const engine = () => (process.argv.includes('webkit') ? 'webkit' : (process.env.ENGINE || 'chromium')).toLowerCase();
const launch = () => engine() === 'webkit' ? webkit.launch() : chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { args: ['--autoplay-policy=no-user-gesture-required'] });
// WebKit has no isMobile option; its own touch emulation is enough
const device = (viewport, extra) => Object.assign({ viewport, hasTouch: true, deviceScaleFactor: 2, userAgent: UA }, engine() === 'webkit' ? {} : { isMobile: true }, extra);
const tap = async (page, x = 1, y = 1) => { await page.touchscreen.tap(x, y); await page.waitForTimeout(150); };

function install() {   // runs inside the page, before the game
  const ios = window.__ios = { tapped: false, locked: false, pending: [], session: 'auto', sessionLog: [], stream: null, gumFail: null, gumCalls: 0, keys: false, ctxs: [], streams: [], prompts: 0 };
  // 3. AudioContext
  const Raw = window.AudioContext || window.webkitAudioContext;
  window.__RawAudioContext = Raw;
  if (Raw) {   // (the Playwright WebKit build for Windows has no Web Audio at all)
  const Gated = class extends Raw {
    constructor(...a) { super(...a); ios.ctxs.push(this); if (!ios.tapped) super.suspend(); }
    resume() { if (ios.tapped && !ios.locked) return super.resume(); return new Promise(res => ios.pending.push(() => super.resume().then(res, res))); }
  };
  window.AudioContext = Gated; window.webkitAudioContext = Gated;
  }
  const interrupt = () => { ios.locked = true; for (const c of ios.ctxs) if (c.state == 'running') c.suspend(); };
  ios.interrupt = interrupt;
  const onTap = e => { if (!e.isTrusted) return; ios.tapped = true; ios.locked = false; const p = ios.pending.splice(0); p.forEach(f => f()); };
  for (const t of ['touchend', 'pointerup', 'click']) addEventListener(t, onTap, true);
  const endMic = () => { for (const s of ios.streams.splice(0)) for (const t of s.getTracks()) { t.stop(); t.dispatchEvent(new Event('ended')); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { interrupt(); endMic(); } });
  const setHidden = h => { for (const k of ['hidden', 'visibilityState']) Object.defineProperty(document, k, { configurable: true, get: () => k == 'hidden' ? h : (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); };
  ios.background = () => setHidden(true);
  ios.foreground = () => { setHidden(false); dispatchEvent(new Event('pageshow')); };
  let land = innerWidth > innerHeight;
  addEventListener('resize', () => { const l = innerWidth > innerHeight; if (l != land) { land = l; interrupt(); } });
  addEventListener('orientationchange', interrupt);
  // 1 + 2. audio session and getUserMedia
  try {
    Object.defineProperty(navigator, 'audioSession', { configurable: true, value: { get type() { return ios.session; }, set type(t) { ios.session = t; ios.sessionLog.push(t); } } });
  } catch (e) { }
  const md = navigator.mediaDevices, realGum = md && md.getUserMedia && md.getUserMedia.bind(md);
  if (md) md.getUserMedia = async c => {
    ios.gumCalls++;
    if (ios.gumFail) throw new DOMException('injected', ios.gumFail);
    if (ios.session == 'playback') throw new DOMException('audio session is playback', 'NotAllowedError');
    if (!ios.tapped) throw new DOMException('no user gesture', 'NotAllowedError');
    ios.prompts++;
    const s = ios.stream ? ios.stream() : realGum ? await realGum(c) : null;
    if (s) { ios.streams.push(s); return s; }
    throw new DOMException('no mic', 'NotFoundError');
  };
  // 4. no Permissions API for mic / midi, no Web MIDI
  if (navigator.permissions) { const q = navigator.permissions.query.bind(navigator.permissions); navigator.permissions.query = d => /^(microphone|midi)$/.test(d && d.name) ? Promise.reject(new TypeError('unsupported permission name')) : q(d); }
  try { delete Navigator.prototype.requestMIDIAccess; } catch (e) { }
  try { delete navigator.requestMIDIAccess; } catch (e) { }
  // 5. no keyboard
  for (const t of ['keydown', 'keyup', 'keypress']) addEventListener(t, e => { if (e.isTrusted && !ios.keys) e.stopImmediatePropagation(); }, true);
}
// the address of the built game: file:// in Chromium; WebKit refuses the manifest and scripts from file:// (origin null), so it gets a tiny local http server
let srv = null;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
// keep: always over http. Under load Chromium can lose localStorage when a file:// page is loaded again (about 1 in 3; never over http), so a test that reloads and expects saved settings needs url(true)
const url = async keep => {
  const root = path.resolve(__dirname, '..', '..'), file = process.env.PAGE || path.join(root, 'index.html');
  if (!keep && engine() !== 'webkit') return 'file://' + file;
  const dir = path.dirname(file);
  srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? path.basename(file) : u);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, r)); srv.unref();
  return 'http://localhost:' + srv.address().port + '/' + path.basename(file);
};
const done = () => { if (srv) srv.close(); };
// phone.js and micCheck.js hung in WebKit on Linux CI (B-44) and can't run in WebKit on Windows (no Web Audio): until someone verifies them there, WebKit skips them
const skipWebkit = name => { if (engine() === 'webkit') { console.log('SKIPPED in WebKit: ' + name + ' needs Web Audio and a microphone stream; not verified in WebKit yet (B-44). Chromium runs it with the iOS shim.'); process.exit(0); } };
module.exports = { skipWebkit, UA, engine, launch, device, tap, install, url, done };
