// Premium checks (B-1093) against a mocked Supabase (cloudMock.js) and a fake Paddle.js (no network).
//  no payment config: nothing is locked (the game is unchanged until PAY is filled in)
//  with payment config: chapters 1-3, Free practice and the weak drill stay free; chapter 4+, practice worlds, daily, speed open the Premium screen
//  guest on the Premium screen is asked to sign in; a signed-in player gets the two plans; the checkout gets the price id and the user id
//  checkout.completed: the game asks the server until Premium shows, then unlocks without a reload; admins and Premium players play everything
//  layout: the Premium screen fits at 320, 375, 430 and desktop
// Usage: node tests/browser/premium.js
require('./guard');
const path = require('path');
const { chromium } = require('playwright');
const mock = require('./cloudMock');
const URL = 'file://' + path.resolve(__dirname, '..', '..', 'index.html');
const fails = [], errs = [];
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg); };
const OPT = { input: 'keys', tier: 1, onb: true, tips: { off: 1 } };
const PAY = { mode: 'live', env: 'sandbox', token: 'test_token', price: { monthly: 'pri_month', lifetime: 'pri_life' }, label: { monthly: '$4.99 a month', lifetime: '$19.99 once, forever' } };
// a fake Paddle.js: records Checkout.open and lets the test fire checkout.completed
const FAKE_PADDLE = `window.Paddle={_cb:null,opened:[],Environment:{set(e){Paddle.env=e;}},Initialize(o){Paddle.token=o.token;Paddle._cb=o.eventCallback;},Checkout:{open(o){Paddle.opened.push(o);},close(){Paddle.closed=true;}}};`;
async function open(b, o, { pay = true, vw = 960, vh = 640 } = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh } });
  const S = await mock.install(ctx, o);
  await ctx.route('https://cdn.paddle.com/**', r => r.fulfill({ status: 200, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' }, body: FAKE_PADDLE }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(([opt, pay]) => { if (pay) window.__TAVI_PAY = pay; if (!localStorage.getItem('tavi-ch1')) localStorage.setItem('tavi-ch1', JSON.stringify(opt)); }, [OPT, pay ? PAY : null]);
  await p.goto(URL); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
  await p.waitForTimeout(400); S.p = p; S.ctx = ctx; return S;
}
const scr = p => p.evaluate(() => !document.getElementById('scr').hidden && document.getElementById('scrT').textContent);
const txt = p => p.evaluate(() => document.getElementById('scrB').textContent);
const state = p => p.evaluate(() => __m.G.state);
async function tryStart(p, cfg) { await p.evaluate(() => __m.toMenu()); await p.evaluate(c => { __m.begin(c); }, cfg); await p.waitForTimeout(600); const s = await scr(p); const st = await state(p); await p.evaluate(() => __m.toMenu()); await p.waitForTimeout(200); return { s, st }; }
const LOCKED = [{ mode: 'story', ch: 4, how: 'play' }, { mode: 'story', ch: 7, how: 'boss' }, { mode: 'practice', world: 'jazz', len: 24 }, { mode: 'daily', tier: 1 }, { mode: 'speed', tier: 1 }];
const FREE = [{ mode: 'story', ch: 1, how: 'play' }, { mode: 'story', ch: 3, how: 'boss' }, { mode: 'practice', world: 'free', src: 'key', len: 8 }, { mode: 'practice', world: 'free', src: 'weak', len: 8 }];
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const world = await (async () => { const S = await open(b, {}, { pay: false }); const w = await S.p.evaluate(() => (__m.PWORLDS || []).map(x => x.id)); await S.ctx.close(); return w; })();
  if (world.length) LOCKED[2].world = world[0];

  // ---- no payment config: nothing locked ----
  {
    const S = await open(b, { session: true }, { pay: false }), p = S.p;
    ok(await p.evaluate(() => !__m.payOn() && __m.premium()), 'no PAY config: payments off, everything counts as Premium');
    for (const c of LOCKED) ok(!(await p.evaluate(c => __m.needsPremium(c) && !__m.premium(), c)), 'no PAY config: ' + JSON.stringify(c) + ' is open');
    await p.evaluate(() => __m.openScr('story')); await p.waitForTimeout(300);
    ok(!/PREMIUM/.test(await txt(p)), 'no PAY config: no PREMIUM tags on the map');
    await S.ctx.close();
  }

  // ---- the real config (mode 'test'): nothing locked unless this browser opened ?paytest=1 ----
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 640 } }); await mock.install(ctx, { session: true });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(opt => { if (!localStorage.getItem('tavi-ch1')) localStorage.setItem('tavi-ch1', JSON.stringify(opt)); }, OPT);
    await p.goto(URL); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
    ok(await p.evaluate(() => __m.PAY.mode == 'test' && !__m.payOn() && __m.premium()), 'real config, no ?paytest: payments off, nothing locked');
    await p.goto(URL + '?paytest=1'); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
    ok(await p.evaluate(() => __m.payOn()), 'real config, ?paytest=1: payments on in this browser');
    await p.goto(URL); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
    ok(await p.evaluate(() => __m.payOn()), '?paytest is remembered');
    await p.goto(URL + '?paytest=0'); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
    ok(await p.evaluate(() => !__m.payOn()), '?paytest=0 turns it off');
    await ctx.close();
  }

  // ---- guest with payment config ----
  {
    const S = await open(b, {}), p = S.p;
    ok(await p.evaluate(() => __m.payOn() && !__m.premium()), 'guest: payments on, not Premium');
    for (const c of LOCKED) { const r = await tryStart(p, c); ok(r.s == 'Tavi Premium', 'guest: ' + JSON.stringify(c) + ' opens the Premium screen'); }
    for (const c of FREE) ok(!(await p.evaluate(c => __m.needsPremium(c), c)), 'free: ' + JSON.stringify(c) + ' needs no Premium');
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200);
    const t = await txt(p);
    ok(/Sign in with Google/.test(t) && !/Lifetime/.test(t), 'guest: Premium screen asks to sign in first, no plans yet');
    ok(/Ask a parent/.test(t) && /Terms/.test(t) && /Refunds/.test(t), 'Premium screen: parent line, Terms and Refunds links');
    await p.evaluate(() => __m.openScr('story')); await p.waitForTimeout(300);
    ok((await p.evaluate(() => document.querySelectorAll('#scrB .premTag').length)) == 4, 'story map: PREMIUM tag on chapters 4-7 only');
    await S.ctx.close();
  }

  // ---- signed in, buys lifetime ----
  {
    const S = await open(b, { session: true }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 });
    ok(S.reqs.some(r => r.path.startsWith('/rest/v1/rpc/my_premium')), 'signed in: Premium state asked from the server');
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200);
    const t = await txt(p);
    ok(/Monthly/.test(t) && /\$4\.99/.test(t) && /Lifetime/.test(t) && /\$19\.99/.test(t), 'signed in: both plans with prices');
    await p.evaluate(() => __m.payBuy('lifetime')); await p.waitForFunction(() => window.Paddle && Paddle.opened.length, null, { timeout: 10000 });
    const o = await p.evaluate(() => ({ o: Paddle.opened[0], env: Paddle.env, tok: Paddle.token }));
    ok(o.env == 'sandbox' && o.tok == 'test_token', 'Paddle set to sandbox with the client token');
    ok(o.o.items[0].priceId == 'pri_life' && o.o.customData.user_id == '00000000-0000-4000-8000-000000000001' && o.o.customer.email == 'player@example.com', 'checkout: lifetime price, user id and email');
    S.o.premium = { premium: true, plan: 'lifetime', status: 'active' };
    await p.evaluate(() => Paddle._cb({ name: 'checkout.completed', data: {} }));
    await p.waitForFunction(() => __m.premium(), null, { timeout: 10000 });
    ok(true, 'checkout.completed: unlocked without a reload');
    await p.waitForTimeout(300);
    ok(/Premium is active/.test(await txt(p)), 'Premium screen says it is active');
    for (const c of LOCKED.slice(0, 1)) ok(!(await p.evaluate(c => __m.needsPremium(c) && !__m.premium(), c)), 'Premium: ' + JSON.stringify(c) + ' opens');
    await p.evaluate(() => __m.openScr('settings')); await p.waitForTimeout(300);
    ok(/Premium, lifetime/.test(await txt(p)) && /Restore purchases/.test(await txt(p)), 'Settings: plan shown with Restore purchases');
    // a refund: the server says no more Premium; Restore purchases locks again
    S.o.premium = { premium: false };
    await p.evaluate(() => __m.premRestore()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !__m.premium()), 'after a refund, Restore purchases locks again');
    await S.ctx.close();
  }

  // ---- admin plays everything ----
  {
    const S = await open(b, { session: true, admin: true, premium: { premium: true, plan: 'admin' } }), p = S.p;
    await p.waitForFunction(() => __m.premium(), null, { timeout: 10000 });
    const r = await tryStart(p, { mode: 'speed', tier: 1 });
    ok(r.s != 'Tavi Premium', 'admin: Speed Climb starts');
    await S.ctx.close();
  }

  // ---- layout ----
  for (const [w, h] of [[320, 640], [375, 700], [430, 900], [1280, 800]]) {
    const S = await open(b, { session: true }, { vw: w, vh: h }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 });
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(300);
    const bad = await p.evaluate(() => { const out = []; for (const e of document.querySelectorAll('#scrB button, #scrB p, #scrB li')) { if (e.scrollWidth > e.clientWidth + 1) out.push(e.textContent.slice(0, 30)); const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) out.push('off:' + e.textContent.slice(0, 30)); } return out.concat(document.documentElement.scrollWidth > innerWidth ? ['page scrolls sideways'] : []); });
    ok(!bad.length, 'layout ' + w + 'x' + h + ': Premium screen fits' + (bad.length ? ' (' + bad.join(' | ') + ')' : ''));
    await p.screenshot({ path: path.resolve(__dirname, '..', '..', 'screens', 'premium-' + w + '.png') });
    await S.ctx.close();
  }

  await b.close();
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  console.log(fails.length ? fails.length + ' premium check(s) failed' : 'premium: all checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
