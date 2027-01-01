// Cloud checks (B-1074 sign-in and merge, B-1075 play events, B-1076 admin, B-1077 privacy note) against a mocked Supabase (cloudMock.js, no network).
//  guest (no config): no Account row, no Admin card, no admin tools, nothing sent anywhere
//  sign-in: the Sign in button goes to Google through Supabase; the #access_token hash is read and wiped; the local save and the cloud copy are merged and uploaded
//  events: a visit, a run start, a stage clear and a run end with the right fields (anonymous: a device id only); a mic check
//  roles: a signed-in non-admin sees none of the admin tools; an admin sees them and the Admin screen shows the mocked numbers
//  B-1110 return rates and funnel on the Admin screen, B-1111 feedback (send, limits, only an admin sees the list), B-1095 Premium numbers, B-1104 the players line (threshold, rounding, daily cache)
// Usage: node tests/browser/cloud.js
require('./guard');
const path = require('path');
const { chromium } = require('playwright');
const mock = require('./cloudMock');
let URL; // http, so saved settings survive a reload (see url in ios.js)
const fails = [], errs = [];
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg); };
const OPT = { input: 'keys', tier: 1, onb: true, tips: { off: 1 } };
async function open(b, o, { prog, hash = '', cloud = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: 960, height: 640 } });
  const S = cloud ? await mock.install(ctx, o) : { reqs: [], events: [] };
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  S.outside = []; p.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(URL.replace('index.html', ''))) S.outside.push(r.url()); });
  await p.addInitScript(([opt, pr]) => { if (!localStorage.getItem('tavi-ch1')) localStorage.setItem('tavi-ch1', JSON.stringify(opt)); if (pr && !sessionStorage.getItem('tavi-seeded')) { sessionStorage.setItem('tavi-seeded', '1'); localStorage.setItem('tavi-ch1-prog', JSON.stringify(pr.prog || pr)); if (pr.owner) localStorage.setItem('tavi-owner', pr.owner); } }, [OPT, prog]);// seeded once per tab, so a reload by the game (sign-out, B-1106) does not seed it again
  await p.goto(URL + hash); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
  await p.waitForTimeout(300); S.p = p; S.ctx = ctx; return S;
}
const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0; }, sel);
const txt = p => p.evaluate(() => document.getElementById('scrB').textContent);
// play one run: answer n signs with the right keys, then end it
async function playRun(p, n, end) {
  await p.evaluate(async () => { __m.opt.input = 'keys'; __m.prog.played = true; await __m.begin({ mode: 'practice', world: 'free', src: 'key', len: 24 }); });
  await p.waitForFunction(() => __m.G.state == 'play', null, { timeout: 30000 });
  for (let i = 0; i < n; i++) {
    const nm = await p.evaluate(() => new Promise(res => { const t0 = performance.now(), iv = setInterval(() => { const a = __m.G.armed; if (a && a.st == 'come') { clearInterval(iv); for (const pc of a.ch.pcs) __m.press(60 + pc); res(a.ch.name); } else if (performance.now() - t0 > 30000) { clearInterval(iv); res(null); } }, 20); }));
    await p.waitForTimeout(250); await p.evaluate(() => { for (let m = 40; m < 100; m++) __m.release(m); }); await p.waitForTimeout(150);
  }
  if (end == 'win') await p.evaluate(() => __m.runEnd(true)); else if (end == 'menu') await p.evaluate(() => __m.toMenu());
}
(async () => {
  URL = await require('./ios').url(true);
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});

  // ---- guest: no config ----
  {
    const S = await open(b, {}, { cloud: false }), p = S.p;
    ok(await p.evaluate(() => !__m.cloudOn()), 'guest: the cloud is off without a config');
    ok(!(await vis(p, '#adminCard')), 'guest: no Admin card on the menu');
    ok(!(await vis(p, '#fbHome')) && !(await vis(p, '#playersLine')), 'guest: no feedback button and no players line on the menu');
    await p.evaluate(() => __m.openScr('settings')); await p.waitForTimeout(200);
    ok(!/Account|Sign in|Privacy/.test(await p.evaluate(() => { const c = document.getElementById('scr').cloneNode(true); c.querySelectorAll('.legalLinks').forEach(e => e.remove()); return c.innerText; })), 'guest: Settings has no Account row (the legal links line of B-1105 aside)');
    ok(!/Tell us what you think/.test(await txt(p)), 'guest: Settings has no feedback button');
    ok(!/Test: unlock Master|listening speed|Listening speed/i.test(await txt(p)), 'guest: no Test: unlock Master and no listening speed in Settings');
    await p.evaluate(() => __m.toMenu()); await playRun(p, 2, 'win'); await p.waitForTimeout(3500);
    ok(S.outside.length == 0, 'guest: nothing is sent anywhere (requests: ' + S.outside.join(',') + ')');
    await p.evaluate(() => { __m.toMenu(); __m.openScr('story'); }); await p.waitForTimeout(300);
    ok(!/whole party/.test(await txt(p)), 'guest: no "Test: the whole party" on the story map');
    await S.ctx.close();
  }

  // ---- sign-in button goes to Google through Supabase ----
  {
    const S = await open(b, {}), p = S.p;
    ok(await p.evaluate(() => __m.cloudOn()), 'config: the cloud is on');
    await p.evaluate(() => __m.openScr('settings')); await p.waitForTimeout(200);
    const t = await txt(p);
    ok(/Account/.test(t) && /Sign in with Google/.test(t) && /Privacy/.test(t) && /Read more/.test(t), 'Settings shows the Account row with the privacy note');
    ok(!(await vis(p, '#adminCard')), 'signed out: no Admin card');
    const nav = p.waitForRequest(r => r.url().includes('/auth/v1/authorize'), { timeout: 10000 }).catch(() => null);
    await p.evaluate(() => [...document.querySelectorAll('#scrB button')].find(x => /Sign in with Google/.test(x.textContent)).click());
    const r = await nav, u = r && new globalThis.URL(r.url());
    ok(u && u.searchParams.get('provider') == 'google' && /index\.html$/.test(u.searchParams.get('redirect_to') || ''), 'Sign in goes to /auth/v1/authorize?provider=google with the page as redirect_to (' + (u && u.search.slice(0, 80)) + ')');
    await S.ctx.close();
  }

  // ---- returning from Google: the hash, the merge and the upload ----
  {
    const local = { ch: { 1: { 1: { stars: 2, best: 800 } } }, ch1: {}, daily: {}, lib: {}, badges: { first: 1000 }, tot: 30, days: { 20000: { n: 40, ok: 30, cpm: 12 } }, played: true };
    const remote = { v: 1, prog: { ch: { 1: { 1: { stars: 3, best: 500 }, 2: { stars: 1, best: 9 } }, 2: { 1: { stars: 2, best: 70 } } }, badges: { first: 500, c100: 800 }, tot: 150, days: { 20000: { n: 20, ok: 20, cpm: 30 }, 20001: { n: 41, ok: 40, cpm: 5 } } }, stats: { C: [4, 1, 2, '1111'] } };
    const S = await open(b, { remote, user: { id: 'u-merge', email: 'player@example.com', name: 'Pat Player' } }, { prog: local, hash: '#access_token=AT0&refresh_token=RT0&expires_in=3600&token_type=bearer' }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.sync == 'ok', null, { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => location.hash == ''), 'the token hash is removed from the address bar');
    const sess = await p.evaluate(() => JSON.parse(localStorage.getItem('tavi-auth') || 'null'));
    ok(sess && sess.at == 'AT0' && sess.rt == 'RT0' && sess.exp > Date.now() / 1000 + 3000, 'the session (access token, refresh token, expiry) is stored in tavi-auth');
    ok(S.reqs.some(r => r.path.startsWith('/auth/v1/user') && r.auth == 'Bearer AT0'), 'the user is read with the access token');
    const m = await p.evaluate(() => ({ prog: __m.prog, stats: __m.stats }));
    ok(m.prog.ch[1][1].stars == 3 && m.prog.ch[1][1].best == 800 && m.prog.ch[1][2] && m.prog.ch[2], 'merged: best stars and score per stage, stages of both sides');
    ok(m.prog.badges.first == 500 && m.prog.badges.c100 == 800 && m.prog.tot == 150, 'merged: badges unite (earlier date), totals take the larger');
    ok(m.prog.days[20000].n == 40 && m.prog.days[20001], 'merged: days unite (streak is worked out from them)');
    ok(m.stats.C && m.stats.C[0] == 4, 'merged: chord stats from the cloud');
    ok(S.progress && S.progress.prog.ch[2] && S.progress.prog.ch[1][1].stars == 3 && S.progress.prog.days[20001], 'the merged progress is uploaded to the account');
    ok(JSON.stringify(S.progress.prog) == await p.evaluate(() => JSON.stringify(__m.prog)), 'the upload equals what the device now holds');
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('tavi-ch1-prog')));
    ok(saved.ch[2] && saved.tot == 150, 'the merge is saved on the device too');
    await p.evaluate(() => __m.openScr('settings')); await p.waitForTimeout(200);
    const t = await txt(p);
    ok(/Signed in as Pat Player/.test(t) && /Sign out/.test(t) && /Delete my cloud data/.test(t) && /Saved to your account/.test(t), 'Settings shows the signed-in name, the saved line, Sign out and Delete my cloud data');
    // a later save is uploaded in the background
    const n0 = S.reqs.filter(r => r.path.startsWith('/rest/v1/progress') && r.method == 'POST').length;
    await p.evaluate(() => { __m.prog.cpmBest = 77; __m.G.runT0 = 0; __m.logDay(true); });
    await p.waitForFunction(() => __m.cloudSt.dirty, null, { timeout: 3000 }).catch(() => {});
    await p.evaluate(() => __m.cloudSync()); await p.waitForTimeout(500);
    ok(S.progress.prog.cpmBest == 77 && S.reqs.filter(r => r.path.startsWith('/rest/v1/progress') && r.method == 'POST').length > n0, 'a later change is uploaded');
    // sign out, then delete
    ok(await p.evaluate(() => localStorage.getItem('tavi-owner') == 'u-merge'), 'the device progress now belongs to this account (tavi-owner, B-1106)');
    await p.evaluate(() => { __m.prog.cpmBest = 88; __m.cloudDirty(); });
    const rl = p.waitForNavigation({ timeout: 10000 }).catch(() => null);
    await p.evaluate(() => [...document.querySelectorAll('#scrB button')].find(x => /^Sign out/.test(x.textContent)).click()); await rl;
    await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
    ok(S.progress.prog.cpmBest == 88, 'Sign out first saves the last change to the account');
    ok(await p.evaluate(() => !localStorage.getItem('tavi-auth') && !__m.cloudSt.user && !localStorage.getItem('tavi-owner')), 'Sign out clears the session and the owner');
    ok(await p.evaluate(() => !__m.prog.tot && !(__m.prog.ch && __m.prog.ch[2])), 'after Sign out the device starts over as a fresh guest (the account keeps its progress in the cloud, B-1106)');
    await S.ctx.close();
  }
  // B-1106: another account's progress on the device (its session ended without a sign-out) never reaches the account that signs in next
  {
    const other = { ch: { 1: { 1: { stars: 3 } }, 2: { 1: { stars: 3 } }, 7: { 1: { stars: 3 } } }, ch1: {}, daily: {}, lib: {}, tot: 900, played: true };
    const S = await open(b, { session: true, remote: { v: 1, prog: { tot: 5, ch: { 1: { 1: { stars: 1 } } } }, stats: {} }, user: { id: 'u-b', email: 'b@example.com', name: 'Bee' } }, { prog: { prog: other, owner: 'u-a' } }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.sync == 'ok', null, { timeout: 20000 }).catch(() => {});
    const m = await p.evaluate(() => ({ tot: __m.prog.tot, ch: Object.keys(__m.prog.ch || {}), owner: localStorage.getItem('tavi-owner') }));
    ok(m.tot == 5 && m.ch.join() == '1' && m.owner == 'u-b', 'a second account on the same device gets only its own progress (' + JSON.stringify(m) + ')');
    ok(S.progress && S.progress.prog.tot == 5 && !S.progress.prog.ch[7], 'the other account\'s chapters are not uploaded to it');
    await S.ctx.close();
  }
  // delete my cloud data
  {
    const S = await open(b, { session: true, remote: { v: 1, prog: { tot: 5 }, stats: {} } }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 });
    await p.evaluate(() => __m.openScr('settings')); await p.waitForTimeout(200);
    await p.evaluate(() => [...document.querySelectorAll('#scrB button')].find(x => /Delete my cloud data/.test(x.textContent)).click());
    ok(await vis(p, '#dlConf'), 'Delete my cloud data asks first');
    await p.evaluate(() => [...document.querySelectorAll('#dlConf button')].find(x => /Yes, delete/.test(x.textContent)).click()); await p.waitForTimeout(600);
    const d = S.reqs.find(r => r.path.includes('delete_my_data'));
    ok(S.deleted && d && /^[0-9a-f]{16}$/.test(d.body.p_did) && await p.evaluate(() => !localStorage.getItem('tavi-auth')), 'after a yes the server deletes the progress and this device\'s play numbers, and the player is signed out');
    ok(await p.evaluate(() => __m.prog.tot == 5 && !localStorage.getItem('tavi-owner')), 'after Delete my cloud data the progress stays on the device as guest progress (no owner)');
    await S.ctx.close();
  }

  // ---- events ----
  {
    const S = await open(b, {}), p = S.p;
    // B-1161: the first screen showed, and only a real touch counts as a person
    await p.evaluate(() => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))); await p.keyboard.press('Shift'); await p.keyboard.press('Shift');
    await playRun(p, 3, 'win'); await p.evaluate(() => __m.toMenu());
    await playRun(p, 1, 'menu');
    await p.waitForTimeout(3600);
    const ev = S.events, kinds = ev.map(e => e.kind);
    ok(kinds.includes('visit') && ev.find(e => e.kind == 'visit').data.ver, 'event: visit with the version');
    const tp = ev.filter(e => e.kind == 'tap');
    ok(kinds.filter(k => k == 'menu').length == 1 && ev.find(e => e.kind == 'menu').data.ms > 0 && tp.length == 1 && tp[0].data.secs >= 0 && !kinds.includes('leave'), 'event: menu and the first real touch, once each (' + JSON.stringify(tp.map(e => e.data)) + ')');
    const rs = ev.find(e => e.kind == 'run_start'), re = ev.find(e => e.kind == 'run_end');
    ok(rs && rs.data.mode == 'practice' && rs.data.input == 'keys' && rs.data.tier == 1 && rs.data.bpm > 0, 'event: run_start has mode, tier, input and bpm (' + JSON.stringify(rs && rs.data) + ')');
    ok(re && re.data.result == 'win' && re.data.ok >= 2 && re.data.secs >= 1 && Object.keys(re.data.chords).length >= 1 && Object.values(re.data.chords).every(a => a[1] <= a[0]), 'event: run_end has result, ok, seconds and per-chord asked/hit (' + JSON.stringify(re && re.data).slice(0, 160) + ')');
    ok(ev.filter(e => e.kind == 'run_end').some(e => e.data.result == 'quit'), 'event: leaving a run to the menu is a run_end with result quit');
    ok(ev.every(e => /^[0-9a-f]{16}$/.test(e.did) && e.did == ev[0].did), 'events carry one random device id and nothing else personal (' + ev[0].did + ')');
    ok(JSON.stringify(ev).indexOf('example.com') < 0 && !ev.some(e => e.user_id || e.email), 'events hold no email or user id');
    ok(S.reqs.filter(r => r.path == '/rest/v1/events').every(r => r.auth == '' && r.apikey == mock.CFG.key), 'events go out with the publishable key only (no user token)');
    await S.ctx.close();
  }
  // B-1161: a page that is hidden before any touch says so, and a touch after that changes nothing
  {
    const S = await open(b, {}), p = S.p;
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.keyboard.press('Shift'); await p.waitForTimeout(3600);
    const k = S.events.map(e => e.kind);
    ok(k.filter(x => x == 'leave').length == 1 && !k.includes('tap'), 'event: leave when the page is hidden before any touch (' + k.join(',') + ')');
    await S.ctx.close();
  }
  // events: a story run's stage clear and the mic check are sent
  {
    const S = await open(b, {}), p = S.p;
    await p.evaluate(async () => { __m.opt.input = 'keys'; __m.prog.played = true; await __m.begin({ mode: 'story', ch: 1, how: 'play', stage: 0 }); });
    await p.waitForFunction(() => __m.G.state == 'play', null, { timeout: 30000 });
    await p.evaluate(() => { __m.G.stage = 0; __m.G.obs.length = 0; });
    await p.evaluate(() => __m.cloudStageClear()); await p.evaluate(() => __m.cloudEvent('mic_check', { heard: 4, total: 5, play: 'piano' }));
    await p.evaluate(() => __m.toMenu()); await p.waitForTimeout(3600);
    const sc = S.events.find(e => e.kind == 'stage_clear'), re = S.events.find(e => e.kind == 'run_end');
    ok(sc && sc.data.mode == 'story' && sc.data.ch == 1 && sc.data.stage == 0, 'event: stage_clear has mode, chapter and stage');
    ok(re && re.data.mode == 'story' && re.data.ch == 1 && re.data.result == 'quit' && re.data.stage == 0, 'event: a story run left at stage 1 is run_end quit with chapter and stage');
    ok(S.events.some(e => e.kind == 'mic_check' && e.data.heard == 4), 'event: mic_check');
    await S.ctx.close();
  }

  // ---- B-1111 feedback: send, limits, nothing for an empty box ----
  {
    const S = await open(b, {}), p = S.p;
    ok(await vis(p, '#fbHome'), 'feedback: the button is on the menu when the cloud is on');
    await p.click('#fbHome'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.getElementById('scrT').textContent) == 'Tell us what you think', 'feedback: the button opens the feedback screen');
    ok(await p.evaluate(() => document.getElementById('fbText').maxLength) == 1000, 'feedback: the box holds at most 1000 characters');
    await p.click('#fbSend'); await p.waitForTimeout(300);
    ok(S.feedback.length == 0 && /few words/.test(await txt(p)), 'feedback: an empty box sends nothing and says so');
    await p.fill('#fbText', '   \n  '); await p.click('#fbSend'); await p.waitForTimeout(300);
    ok(S.feedback.length == 0, 'feedback: a box with only spaces sends nothing');
    await p.fill('#fbText', 'The boss is too hard'); await p.click('#fbSend'); await p.waitForFunction(() => /Thank you/.test(document.getElementById('fbMsg').textContent), null, { timeout: 5000 });
    const f = S.feedback[0], did = await p.evaluate(() => localStorage.getItem('tavi-did'));
    ok(S.feedback.length == 1 && f.txt == 'The boss is too hard' && f.screen == 'menu' && f.did == did && /^v?\d/.test(f.ver || 'v0') && Object.keys(f).sort().join() == 'chapter,did,screen,txt,ver', 'feedback: one anonymous row (text, device id, screen, version, no name or email): ' + JSON.stringify(f));
    ok(await p.evaluate(() => document.getElementById('fbText').value) == '', 'feedback: the box is cleared after sending');
    // the length limit holds even when the box is bypassed
    await p.evaluate(() => __m.cloudFeedback('x'.repeat(1500), 'menu')); await p.waitForTimeout(300);
    ok(S.feedback.length == 2 && S.feedback[1].txt.length == 1000, 'feedback: more than 1000 characters are cut to 1000 before sending');
    ok(await p.evaluate(async () => (await __m.cloudFeedback('', 'menu')) === false) && S.feedback.length == 2, 'feedback: cloudFeedback with an empty text sends nothing');
    // from Settings
    await p.evaluate(() => { __m.toMenu(); __m.openScr('settings'); }); await p.waitForTimeout(200);
    ok(/Tell us what you think/.test(await txt(p)), 'feedback: Settings has the button');
    await p.evaluate(() => [...document.querySelectorAll('#scrB button')].find(x => /Tell us what you think/.test(x.textContent)).click()); await p.waitForTimeout(200);
    await p.fill('#fbText', 'From settings'); await p.click('#fbSend'); await p.waitForTimeout(400);
    ok(S.feedback.length == 3 && S.feedback[2].screen == 'settings', 'feedback: sent from Settings is marked settings');
    ok(await p.evaluate(() => document.getElementById('bBack').textContent) == '‹ Back', 'feedback: Back returns to Settings when opened from there');
    // a failing server: the text stays, the player is told
    S.o.feedbackFail = true; await p.fill('#fbText', 'Will fail'); await p.click('#fbSend'); await p.waitForTimeout(500);
    ok(/Could not send/.test(await p.evaluate(() => document.getElementById('fbMsg').textContent)) && (await p.evaluate(() => document.getElementById('fbText').value)) == 'Will fail', 'feedback: a failed send keeps the text and says so');
    ok(!(await p.evaluate(() => { const P = document.querySelector('#scr .panel'); return P.scrollWidth > P.clientWidth + 1; })), 'feedback: no sideways scroll');
    await S.ctx.close();
  }

  // ---- B-1104 the players line: hidden below the threshold, rounded number above, cached for a day ----
  {
    let S = await open(b, { players: 499 }), p = S.p;
    ok(S.reqs.some(r => r.path.includes('rpc/player_count')), 'players: the number is asked from the server');
    ok(!(await vis(p, '#playersLine')) && await p.evaluate(() => __m.playersText()) == '', 'players: 499 is below the threshold, the line is hidden');
    await S.ctx.close();
    S = await open(b, { players: 1200 }); p = S.p;
    ok(await p.evaluate(() => __m.PLAYERS_MIN) == 500, 'players: the threshold is 500');
    ok(await vis(p, '#playersLine') && (await p.evaluate(() => document.getElementById('playersLine').textContent)) == '1,200+ players', 'players: 1200 shows "1,200+ players" on the menu');
    ok(!(await vis(p, '#hubInfo .players')), 'players: no made-up number anywhere else');
    const n0 = S.reqs.filter(r => r.path.includes('rpc/player_count')).length;
    await p.reload(); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 }); await p.waitForFunction(() => { const e = document.getElementById('playersLine'); return e && !e.hidden && e.offsetParent; }, null, { timeout: 5000 }).catch(() => {});
    { const n1 = S.reqs.filter(r => r.path.includes('rpc/player_count')).length, v1 = await vis(p, '#playersLine'), st = await p.evaluate(() => ({ c: localStorage.getItem('tavi-players'), t: document.getElementById('playersLine').textContent, h: document.getElementById('playersLine').hidden }));
      ok(n1 == n0 && v1, 'players: the number is cached for a day (no second request, the line shows at once)' + (n1 == n0 && v1 ? '' : ' [requests ' + n0 + ' -> ' + n1 + ', visible ' + v1 + ', ' + JSON.stringify(st) + ']')); }
    await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('tavi-players')); c.t -= 2 * 86400000; localStorage.setItem('tavi-players', JSON.stringify(c)); }); S.o.players = 1700;
    await p.reload(); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 }); await p.waitForTimeout(500);
    ok((await p.evaluate(() => document.getElementById('playersLine').textContent)) == '1,700+ players', 'players: after a day it is asked again');
    await S.ctx.close();
    S = await open(b, { players: 0, down: true }); p = S.p;
    ok(!(await vis(p, '#playersLine')), 'players: offline or unknown, the line stays hidden');
    await S.ctx.close();
  }

  // ---- offline: nothing breaks ----
  {
    const S = await open(b, { session: true, down: true }), p = S.p;
    await playRun(p, 1, 'win'); await p.waitForTimeout(3600);
    ok(await p.evaluate(() => __m.G.state != 'play'), 'offline: a run still plays and ends, requests fail silently');
    await S.ctx.close();
  }

  // ---- a regular signed-in player: no admin tools ----
  {
    const S = await open(b, { session: true, admin: false }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 }); await p.waitForTimeout(500);
    ok(S.reqs.some(r => r.path.includes('rpc/is_admin')), 'the page asks the server is_admin() after sign-in');
    ok(!(await vis(p, '#adminCard')), 'non-admin: no Admin card');
    await p.evaluate(() => __m.openScr('settings')); await p.waitForTimeout(200);
    ok(!/Test: unlock Master|Listening speed/.test(await txt(p)) && !(await vis(p, '#listenSpeed')), 'non-admin: no Test: unlock Master, no listening speed in Settings');
    await p.evaluate(() => { __m.toMenu(); __m.openScr('story'); }); await p.waitForTimeout(300);
    ok(!/whole party/.test(await txt(p)), 'non-admin: no "Test: the whole party"');
    const say = await p.evaluate(() => { const c = document.querySelector('.mcl'); c.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: c.getBoundingClientRect().top + 80, bubbles: true })); const i = document.querySelector('.jinfo'); return { t: i.textContent, btn: [...i.querySelectorAll('button')].map(x => x.textContent) }; });
    ok(!/Visit anyway|visit early/.test(say.t), 'non-admin: the clouds say what hides there but have no Visit anyway (' + say.btn.join('|') + ')');
    await p.evaluate(() => __m.openScr('admin')); await p.waitForTimeout(200);
    ok(/for the game admins/.test(await txt(p)), 'non-admin: the Admin screen refuses');
    ok(!/Latest feedback/.test(await txt(p)) && !S.reqs.some(r => r.path.includes('/rest/v1/feedback') && r.method == 'GET'), 'non-admin: the Admin screen shows no feedback and the page does not ask for it');
    ok(await p.evaluate(async () => (await (await fetch('https://tavi-test.supabase.co/rest/v1/feedback')).json()).length) == 0, 'the mocked server gives a non-admin no feedback rows (RLS is on the real one)');
    ok(await p.evaluate(async () => (await fetch('https://tavi-test.supabase.co/rest/v1/rpc/admin_stats', { method: 'POST', body: '{}' })).status) == 403, 'the mocked server refuses admin_stats to a non-admin (RLS is on the real one)');
    await S.ctx.close();
  }

  // ---- an admin: tools and the Admin screen ----
  {
    const stats = { players: { total: 42, returning: 11 }, runs: { started: 120, finished: 80, won: 30 },
      days: Array.from({ length: 14 }, (_, i) => ({ d: '2026-12-' + String(i + 1).padStart(2, '0'), players: i + 1, runs: i * 2 })),
      dropoff: [{ ch: 1, stage: 0, clear: 50, win: 0, lose: 3, quit: 2 }, { ch: 1, stage: 3, clear: 0, win: 30, lose: 9, quit: 4 }],
      chords: [{ input: 'mic', chord: 'Cmaj7', asked: 100, hit: 71 }, { input: 'keys', chord: 'G7sus4', asked: 20, hit: 20 }], mic: { checks: 6, heard_avg: 4.5 },
      retention: { new: 200, d1_n: 150, d1: 45, d7_n: 80, d7: 12, weeks: [{ week: '2026-11-30', new: 60, d1_n: 60, d1: 24, d7_n: 60, d7: 9 }, { week: '2026-12-07', new: 140, d1_n: 90, d1: 21, d7_n: 20, d7: 3 }] },
      funnel: { visited: 200, started: 120, finished: 80, stage1: 50, boss1: 10 },
      lastseen: [{ kind: 'visit', ch: null, stage: null, result: null, n: 40 }, { kind: 'run_end', ch: '1', stage: '3', result: 'lose', n: 7 }, { kind: 'run_start', ch: '1', stage: '1', result: null, n: 5 }],
      premium: { monthly: 7, lifetime: 3, new: 4, canceled: 2, refunded: 1 }, installs: 9 };
    const feedback = [{ at: '2026-12-16T09:30:00Z', txt: 'Great game, but the daily is hard', chapter: 2, screen: 'menu', ver: 'v0.10' }, { at: '2026-12-15T18:00:00Z', txt: 'Mic check helped', chapter: null, screen: 'settings', ver: 'v0.10' }];
    const S = await open(b, { session: true, admin: true, stats, feedback }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.admin, null, { timeout: 10000 }); await p.waitForTimeout(400);
    ok(await vis(p, '#adminCard'), 'admin: the Admin card shows on the menu');
    await p.evaluate(() => __m.openScr('settings')); await p.waitForTimeout(300);
    ok(/Test: unlock Master/.test(await txt(p)) && await vis(p, '#listenSpeed') && /^Listening/.test(await p.evaluate(() => document.getElementById('listenSpeed').textContent)) && !/\bAI\b/.test(await txt(p)), 'admin: Test: unlock Master and the listening speed show in Settings');
    await p.evaluate(() => { __m.toMenu(); __m.openScr('story'); }); await p.waitForTimeout(300);
    ok(/Test: the whole party/.test(await txt(p)), 'admin: Test: the whole party shows');
    const say = await p.evaluate(() => { const c = document.querySelector('.mcl'); c.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: c.getBoundingClientRect().top + 80, bubbles: true })); const i = document.querySelector('.jinfo'); return [...i.querySelectorAll('button')].map(x => x.textContent); });
    ok(say.includes('Visit anyway'), 'admin: Visit anyway shows on the clouds');
    await p.evaluate(() => document.querySelector('#menu') && __m.toMenu()); await p.click('#adminCard'); await p.waitForTimeout(700);
    const t = await txt(p);
    ok(await p.evaluate(() => document.getElementById('scrT').textContent) == 'Admin', 'the Admin card opens the Admin screen');
    ok(/42/.test(t) && /11/.test(t) && /80 \/ 120/.test(t), 'Admin shows players, returning and runs finished/started from the server numbers');
    ok(/Ch 1 · stage 1/.test(t) && /Ch 1 · boss/.test(t) && /50 passed/.test(t) && /9 lost · 4 left/.test(t), 'Admin shows where players stop');
    ok(/Cmaj7 · mic/.test(t) && /71%/.test(t) && /G7sus4 · keys/.test(t) && /100%/.test(t), 'Admin shows the hit rate per chord and input');
    ok(await p.evaluate(() => document.querySelectorAll('#scrB .pcol').length) == 14, 'Admin shows a bar per day');
    const ret = await p.evaluate(() => document.getElementById('adminRet').textContent);
    ok(/200new players/.test(ret) && /30%back on day 1/.test(ret) && /15%back within 7 days/.test(ret), 'Admin B-1110: new players 200, day 1 = 45 of 150 = 30%, day 7 = 12 of 80 = 15% (rates use the players old enough)');
    ok(/Week of 11-30/.test(t) && /day 1 40% · day 7 15%/.test(t) && /Week of 12-07/.test(t) && /day 1 23% · day 7 15%/.test(t), 'Admin B-1110: the same by first-visit week');
    const fun = await p.evaluate(() => document.getElementById('adminFunnel').textContent);
    ok(/Opened the game200100%/.test(fun) && /Started a run12060%/.test(fun) && /Finished a run8040%/.test(fun) && /Cleared stage 15025%/.test(fun) && /Beat boss 1105%/.test(fun), 'Admin B-1110: the first-run funnel with the share of those who opened the game: ' + fun);
    const gone = await p.evaluate(() => document.getElementById('adminGone').textContent);
    ok(/Menu, never started a run40/.test(gone) && /Lost · ch 1 boss7/.test(gone) && /Started a run · ch 1 stage 25/.test(gone), 'Admin B-1110: where players who never came back were last seen: ' + gone);
    const pm = await p.evaluate(() => document.getElementById('adminPrem').textContent + ' ' + document.getElementById('scrB').textContent);
    ok(/7monthly/.test(pm) && /3lifetime/.test(pm) && /4new this period/.test(pm) && /Cancellations: 2/.test(pm) && /Refunds: 1/.test(pm), 'Admin B-1095: Premium players, new, cancellations and refunds');
    ok(await p.evaluate(() => document.getElementById('adminInstalls').textContent) == 'Added to the home screen: 9 (this period)', 'Admin B-1113: installs in the period (one number)');
    const fb = await p.evaluate(() => [...document.querySelectorAll('#adminFeedback .fbRow')].map(x => x.textContent));
    ok(fb.length == 2 && /2026-12-16 · ch 2 · menu · v0\.10Great game, but the daily is hard/.test(fb[0]) && /Mic check helped/.test(fb[1]), 'Admin B-1111: the latest feedback is listed, newest first');
    ok(S.reqs.some(r => r.path.startsWith('/rest/v1/feedback?') && r.method == 'GET' && /order=at\.desc/.test(r.path)), 'Admin B-1111: the list is read newest first');
    ok(await p.evaluate(() => { const P = document.querySelector('#scr .panel'); return P.scrollWidth <= P.clientWidth + 1; }), 'Admin has no sideways scroll');
    await p.screenshot({ path: path.resolve(__dirname, '..', '..', 'screens', 'cloud-admin.png') }).catch(() => {});
    await S.ctx.close();
  }

  // ---- phone widths: the menu line and button, the feedback screen, the Admin numbers fit (B-1104, B-1110, B-1111) ----
  for (const [w, h] of [[320, 640], [375, 700], [430, 900]]) {
    const stats = { players: { total: 4200, returning: 1100 }, runs: { started: 12000, finished: 8000, won: 3000 }, days: [], dropoff: [], chords: [], mic: { checks: 0, heard_avg: 0 },
      retention: { new: 2000, d1_n: 1500, d1: 450, d7_n: 800, d7: 120, weeks: [{ week: '2026-11-30', new: 600, d1_n: 600, d1: 240, d7_n: 600, d7: 90 }] },
      funnel: { visited: 2000, started: 1200, finished: 800, stage1: 500, boss1: 100 },
      lastseen: [{ kind: 'run_end', ch: '1', stage: '3', result: 'lose', n: 70 }, { kind: 'stage_clear', ch: '3', stage: '2', result: null, n: 12 }], premium: { monthly: 70, lifetime: 30, new: 40, canceled: 20, refunded: 10 } };
    const feedback = [{ at: '2026-12-16T09:30:00Z', txt: 'A very long message with a_really_long_unbroken_word_that_could_push_the_box_wider_than_the_phone_screen_if_it_was_not_wrapped', chapter: 5, screen: 'settings', ver: 'v0.10 · abcdef1' }];
    const S = await open(b, { session: true, admin: true, players: 12000, stats, feedback }), p = S.p; await p.setViewportSize({ width: w, height: h });
    await p.waitForFunction(() => __m.cloudSt.admin, null, { timeout: 10000 }); await p.waitForTimeout(400);
    const fit = async what => { const bad = await p.evaluate(() => { const out = []; for (const e of document.querySelectorAll('.ov:not([hidden]) button, .ov:not([hidden]) p, .ov:not([hidden]) .crow, .ov:not([hidden]) .fbRow, .ov:not([hidden]) textarea')) { if (e.getClientRects().length == 0) continue; const r = e.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 || r.right > innerWidth + 1 || r.left < -1) out.push((e.textContent || e.id).slice(0, 30)); } return out.concat(document.documentElement.scrollWidth > innerWidth ? ['page scrolls sideways'] : []); });
      ok(!bad.length, `layout ${w}x${h}: ${what} fits` + (bad.length ? ' (' + bad.join(' | ') + ')' : '')); };
    ok((await p.evaluate(() => document.getElementById('playersLine').textContent)) == '12,000+ players', `layout ${w}: players line "${await p.evaluate(() => document.getElementById('playersLine').textContent)}"`);
    await fit('the menu'); await p.screenshot({ path: path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1111', `menu-${w}.png`) });
    await p.evaluate(() => __m.openScr('feedback')); await p.waitForTimeout(250); await p.fill('#fbText', 'Some text '.repeat(30)); await fit('the feedback screen'); await p.screenshot({ path: path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1111', `feedback-${w}.png`) });
    await p.evaluate(() => { __m.toMenu(); __m.openScr('admin'); }); await p.waitForFunction(() => document.getElementById('adminFeedback'), null, { timeout: 5000 }); await p.waitForTimeout(200);
    await fit('the Admin screen'); await p.screenshot({ path: path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1110', `admin-${w}.png`), fullPage: false });
    await S.ctx.close();
  }

  await b.close();
  if (errs.length) { console.log('PAGE ERRORS:\n' + errs.join('\n')); fails.push('page errors'); } else console.log('no page errors');
  if (fails.length) { console.log('\n' + fails.length + ' check(s) failed'); process.exit(1); }
  console.log('\ncloud: all checks passed');
})();
