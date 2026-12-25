// Premium checks (B-1093) against a mocked Supabase (cloudMock.js) and a fake Paddle.js (no network).
//  no payment config: nothing is locked (the game is unchanged until PAY is filled in)
//  with payment config: chapters 1-3, Free practice and the weak drill stay free; chapter 4+, practice worlds, daily, speed open the Premium screen
//  guest on the Premium screen is asked to sign in; a signed-in player gets the two plans; the checkout gets the price id and the user id
//  checkout.completed: the game asks the server until Premium shows, then unlocks without a reload; admins and Premium players play everything
//  B-1097: right after payment the game sends the transaction id to paddle-confirm and unlocks at once; another user's transaction is refused (the game stays locked); without the function the 0.5 s polling still unlocks within seconds
//  B-1104: the players line on the Premium screen (hidden below the threshold)
//  layout: the Premium screen fits at 320, 375, 430 and desktop
//  B-1098: the prices are the big line of each plan, both buttons the same height (screenshots in docs/qa/items/B-1098/)
//  B-1109: the Free vs Premium table, Continue free on every Premium screen, one automatic offer a day, only back on the menu (never in a run)
//  B-1159: the free week starts Premium at the checkout (trial price, card needed): the offer for a guest and a new account, no second one, the free week's state, a cancel inside it; nobody gets a week by itself any more
//  B-1100: a free week from before B-1159 (7 days from prog.trial0) runs to its end, with its countdown on the home screen and the Premium screen; the launch bonus timer before and
//          after LAUNCH_END, the Founder badge (the server's word), the paywall after boss 3 with the chapter 4 teaser (a note instead during the free week)
//  B-1154: after paying: "You're Premium!" on the home screen, the Premium line there, a Premium screen without prices, no second payment, "ends" for a booked cancel
//  B-1118: the weak-chord drill, Free practice and the first practice world stay free
// Usage: node tests/browser/premium.js
require('./guard');
const path = require('path');
const { chromium } = require('playwright');
const mock = require('./cloudMock');
let URL; // http, so saved settings survive a reload (see url in ios.js)
const onArt = require('./onArt');
const fails = [], errs = [];
require('fs').mkdirSync(path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1098'), { recursive: true });require('fs').mkdirSync(path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1126'), { recursive: true });
const SHOTS = path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1154'); require('fs').mkdirSync(SHOTS, { recursive: true });
const WEEK = path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1159'); require('fs').mkdirSync(WEEK, { recursive: true });
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg); };
const OPT = { input: 'keys', tier: 1, onb: true, tips: { off: 1 }, goal: 40 };// goal: the daily-goal question (B-1120) comes before the first offer, so these tests start with a goal chosen; firstrun.js checks the question
const PAY = { mode: 'live', env: 'sandbox', token: 'test_token', price: { monthly: 'pri_month', trial: 'pri_trial', lifetime: 'pri_life' }, label: { monthly: '$4.99 a month', lifetime: '$19.99 once, forever' } };
const NOPAY = { mode: 'off', env: 'sandbox', token: '', price: {}, label: {} };// payments switched off
// a fake Paddle.js: records Checkout.open and lets the test fire checkout.completed
const FAKE_PADDLE = `window.Paddle={_cb:null,opened:[],Environment:{set(e){Paddle.env=e;}},Initialize(o){Paddle.token=o.token;Paddle._cb=o.eventCallback;},Checkout:{open(o){Paddle.opened.push(o);},close(){Paddle.closed=true;}}};`;
const DAY = 86400000;
const offFrame = async (p, what) => { const art = await p.evaluate(onArt); ok(!art.length, 'button art, ' + what + ': every text stays off the frame of its button' + (art.length ? ': ' + art.map(x => x.join(' ')).join(' | ') : '')); };// B-1155
// prog on the device: by default an old free week that is long over; {trial0: Date.now()} = an old one that runs; null leaves a brand new player
const OLD = () => ({ trial0: Date.now() - 30 * DAY, lk: 1, played: true, tot: 50 });
// screen sizes run three at a time, so the whole file stays well inside the guard's time limit
async function sideBySide(list, f) { const q = [...list]; await Promise.all([0, 1, 2].map(async () => { while (q.length) await f(q.shift()); })); }
async function open(b, o, { pay = true, vw = 960, vh = 640, prog = OLD() } = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh } });
  const S = await mock.install(ctx, o);
  await ctx.route('https://cdn.paddle.com/**', r => r.fulfill({ status: 200, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' }, body: FAKE_PADDLE }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(([opt, pay, prog]) => { if (pay) window.__TAVI_PAY = pay; if (!localStorage.getItem('tavi-ch1')) localStorage.setItem('tavi-ch1', JSON.stringify(opt)); if (prog && !localStorage.getItem('tavi-ch1-prog')) localStorage.setItem('tavi-ch1-prog', JSON.stringify(prog)); }, [OPT, pay ? PAY : NOPAY, prog]);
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
  URL = await require('./ios').url(true);
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const world = await (async () => { const S = await open(b, {}, { pay: false }); const w = await S.p.evaluate(() => __m.PWORLDS.map(x => x.id)); await S.ctx.close(); return w; })();
  LOCKED[2].world = world[1]; FREE.push({ mode: 'practice', world: world[0], len: 24 });   // B-1118: the first (Easy) world is free, the rest is Premium

  // ---- no payment config: nothing locked ----
  {
    const S = await open(b, { session: true }, { pay: false }), p = S.p;
    ok(await p.evaluate(() => !__m.payOn() && __m.premium()), 'no PAY config: payments off, everything counts as Premium');
    for (const c of LOCKED) ok(!(await p.evaluate(c => __m.needsPremium(c) && !__m.premium(), c)), 'no PAY config: ' + JSON.stringify(c) + ' is open');
    await p.evaluate(() => __m.openScr('story')); await p.waitForTimeout(300);
    ok(!/PREMIUM/.test(await txt(p)), 'no PAY config: no PREMIUM tags on the map');
    await S.ctx.close();
  }

  // ---- the real config (mode 'live', B-1156): payments on for everyone ----
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 640 } }); await mock.install(ctx, { session: true });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(opt => { if (!localStorage.getItem('tavi-ch1')) localStorage.setItem('tavi-ch1', JSON.stringify(opt)); }, OPT);
    await p.goto(URL); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
    ok(await p.evaluate(() => __m.PAY.mode == 'live' && __m.PAY.env == 'production' && __m.payOn() && !__m.premium() && !__m.prog.trial0), 'real config: payments on for everyone, and a new player gets no free week by itself (B-1159)');
    if (await p.evaluate(() => !__m.PAY.price.trial)) console.log('NOTE price.trial is empty');
    ok(await p.evaluate(() => (__m.PAY.env == 'production' ? /^live_/ : /^test_/).test(__m.PAY.token) && /^pri_/.test(__m.PAY.price.monthly) && /^pri_/.test(__m.PAY.price.lifetime) && /^pri_/.test(__m.PAY.price.trial) && new Set(Object.values(__m.PAY.price)).size == 3), 'real config: the token belongs to the same Paddle side (live or sandbox) as env');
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
    // inside the free week, like a real first buyer (access was already open, so only the paid state changes)
    const S = await open(b, { session: true }, { prog: { ...OLD(), trial0: Date.now() - DAY, off: { d0: 1 } } }), p = S.p; await p.evaluate(() => localStorage.setItem('tavi-cele', '1'));
    await p.waitForFunction(() => __m.cloudSt.user && __m.premSt.checked, null, { timeout: 10000 });
    ok(S.reqs.some(r => r.path.startsWith('/rest/v1/rpc/my_premium')), 'signed in: Premium state asked from the server');
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200);
    const t = await txt(p);
    ok(/Monthly/i.test(t) && /\$4\.99/.test(t) && /Lifetime/i.test(t) && /\$19\.99/.test(t), 'signed in: both plans with prices');
    await p.evaluate(() => __m.payBuy('lifetime')); await p.waitForFunction(() => window.Paddle && Paddle.opened.length, null, { timeout: 10000 });
    const o = await p.evaluate(() => ({ o: Paddle.opened[0], env: Paddle.env, tok: Paddle.token }));
    ok(o.env == 'sandbox' && o.tok == 'test_token', 'Paddle set to sandbox with the client token');
    ok(o.o.items[0].priceId == 'pri_life' && o.o.customData.user_id == '00000000-0000-4000-8000-000000000001' && o.o.customer.email == 'player@example.com', 'checkout: lifetime price, user id and email');
    S.o.confirm = { status: 200, body: { ok: true, plan: 'lifetime' }, premium: { premium: true, plan: 'lifetime', status: 'active' } };
    const t0 = Date.now(); S.o.premium = { premium: false };
    await p.evaluate(() => Paddle._cb({ name: 'checkout.completed', data: { transaction_id: 'txn_01hv8wptq8987qeqzq7xyl3bnb' } }));
    ok(await p.evaluate(() => /Unlocking/.test(document.getElementById('premMsg').textContent) && !document.querySelector('.premBuy')), 'checkout.completed: the Premium screen says "Unlocking..." at once, without the prices');
    await p.waitForFunction(() => __m.premSt.on, null, { timeout: 10000 });
    ok(Date.now() - t0 < 3000, 'checkout.completed: unlocked without a reload in ' + (Date.now() - t0) + ' ms');
    ok(S.confirms.length == 1 && S.confirms[0].body.txn == 'txn_01hv8wptq8987qeqzq7xyl3bnb' && /^Bearer \S+/.test(S.confirms[0].auth), 'B-1097: the game sent the transaction id to paddle-confirm with the player token: ' + JSON.stringify(S.confirms[0]));
    // B-1154: home, "You're Premium!", the gold Premium line, and no prices anywhere
    await p.waitForFunction(() => !document.getElementById('celO').hidden, null, { timeout: 5000 });
    ok(await p.textContent('#celT') == "You're Premium!" && await p.evaluate(() => !document.getElementById('menu').hidden), 'B-1154: after paying, the home screen opens "You\'re Premium!"');
    await p.waitForTimeout(1200); await p.screenshot({ path: path.resolve(SHOTS, 'celebration.png') });
    await p.click('#celGo'); await p.waitForTimeout(300);
    ok(await p.textContent('#trialLine') == 'Premium', 'B-1154: the home screen says Premium');
    await p.screenshot({ path: path.resolve(SHOTS, 'home.png') });
    await p.click('#trialLine'); await p.waitForTimeout(300);
    ok(/You're Premium!/.test(await txt(p)) && !/\$|Continue free|MONTHLY/.test(await txt(p)), 'B-1154: the Premium screen says it is on and shows no prices');
    await p.evaluate(() => { Paddle.opened.length = 0; return __m.payBuy('monthly'); });
    ok(await p.evaluate(() => !Paddle.opened.length), 'B-1154: a Premium player cannot pay twice');
    for (const c of LOCKED.slice(0, 1)) ok(!(await p.evaluate(c => __m.needsPremium(c) && !__m.premium(), c)), 'Premium: ' + JSON.stringify(c) + ' opens');
    await p.evaluate(() => __m.openScr('settings')); await p.waitForTimeout(300);
    ok(/Premium, lifetime/.test(await txt(p)) && /Restore purchases/.test(await txt(p)), 'Settings: plan shown with Restore purchases');
    // a refund: the server says no more Premium; Restore purchases locks again
    S.o.premium = { premium: false };
    await p.evaluate(() => __m.premRestore()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !__m.premSt.on), 'after a refund, Restore purchases locks again');
    await S.ctx.close();
  }

  // ---- B-1097: a refused confirm (someone else's transaction) leaves the game locked; no function at all still unlocks by polling ----
  {
    const S = await open(b, { session: true, confirm: { status: 403, body: { ok: false, why: 'transaction belongs to someone else' } } }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 });
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200);
    await p.evaluate(() => __m.premWait('txn_01hv8wptq8987qeqzq7xyl3bnb')); await p.waitForTimeout(2500);
    ok(S.confirms.length == 1, 'refused confirm: asked once, a refusal is not retried (' + S.confirms.length + ')');
    ok(await p.evaluate(() => !__m.premium()), 'refused confirm: Premium stays locked');
    ok(S.reqs.filter(r => r.path.includes('rpc/my_premium')).length >= 4, 'refused confirm: the game keeps asking the server (the webhook is the fallback)');
    await S.ctx.close();
  }
  {
    const S = await open(b, { session: true }), p = S.p;   // default: the function answers 404 (not deployed)
    await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 });
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200);
    const t0 = Date.now(); setTimeout(() => { S.o.premium = { premium: true, plan: 'lifetime', status: 'active' }; }, 1200);
    await p.evaluate(() => __m.premWait('txn_01hv8wptq8987qeqzq7xyl3bnb'));
    ok(await p.evaluate(() => __m.premium()) && Date.now() - t0 < 4000, 'no function: the 0.5 s polling unlocks right after the webhook wrote the row (' + (Date.now() - t0) + ' ms)');
    await S.ctx.close();
  }
  {
    const S = await open(b, { session: true, confirm: { status: 202, body: { ok: false, pending: true } } }), p = S.p;   // Paddle not finished yet: asked again
    await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 });
    await p.evaluate(() => { __m.premWait('txn_01hv8wptq8987qeqzq7xyl3bnb'); }); await p.waitForTimeout(2600);
    ok(S.confirms.length >= 2, 'pending confirm: the game asks again a moment later (' + S.confirms.length + ' calls)');
    S.o.confirm = { status: 200, body: { ok: true }, premium: { premium: true, plan: 'lifetime', status: 'active' } };
    await p.waitForFunction(() => __m.premium(), null, { timeout: 8000 });
    ok(true, 'pending confirm: unlocks once the confirm succeeds');
    await S.ctx.close();
  }

  // ---- B-1104 players line on the Premium screen ----
  for (const [n, want] of [[300, ''], [2500, '2,500+ players']]) {
    const S = await open(b, { session: true, players: n }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 }); await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(300);
    const t = await p.evaluate(() => { const e = document.getElementById('premPlayers'); return e && !e.hidden && e.getClientRects().length ? e.textContent : ''; });
    ok(t == want, 'players line on the Premium screen with ' + n + ' players: "' + t + '"');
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

  // ---- B-1118: the weak-chord drill, Free practice and the first world are free; the other worlds are not ----
  {
    const S = await open(b, {}), p = S.p;
    ok(await p.evaluate(w => __m.PWORLDS.length == 9 && !__m.needsPremium({ mode: 'practice', world: w[0] }) && __m.needsPremium({ mode: 'practice', world: w[1] }), world), 'B-1118: the first practice world is free, the second needs Premium');
    for (const c of [{ mode: 'practice', world: 'free', src: 'weak', len: 8 }, { mode: 'practice', world: world[0], len: 8 }]) { const r = await tryStart(p, c); ok(r.s != 'Tavi Premium' && r.st != 'menu', 'B-1118: ' + JSON.stringify(c) + ' starts without Premium'); }
    for (const c of [{ mode: 'practice', world: world[1], len: 8 }, { mode: 'practice', world: world[8], len: 8 }]) { const r = await tryStart(p, c); ok(r.s == 'Tavi Premium', 'B-1118: ' + JSON.stringify(c) + ' opens the Premium screen'); }
    await p.evaluate(() => __m.openScr('practice')); await p.waitForTimeout(300);
    const tags = await p.evaluate(() => [...document.querySelectorAll('#scrB .tile')].map(t => [t.querySelector('b').firstChild.textContent, !!t.querySelector('.premTag')]));
    ok(tags.length == 9 && tags.filter(t => !t[1]).length == 1 && !tags[0][1], 'B-1118: the practice screen tags 8 of 9 worlds PREMIUM, not the first: ' + JSON.stringify(tags.map(t => +t[1])));
    ok(/Weak drill, Free practice, 1st world/.test(await (async () => { await p.evaluate(() => __m.openScr('premium')); return txt(p); })()), 'B-1118: the Premium screen table says so');
    await S.ctx.close();
  }

  // ---- B-1098 + B-1109: prices, table, Continue free (signed in, free week used) ----
  {
    const S = await open(b, { session: true }), p = S.p; await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 });
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(300);
    const g = await p.evaluate(() => {
      const pl = [...document.querySelectorAll('.premBuy .plan')], bt = pl.map(x => x.closest('button').getBoundingClientRect().height);
      const rows = [...document.querySelectorAll('.premTbl tbody tr')].map(r => r.textContent);
      const f = document.querySelector('.premFree');
      return { price: pl.map(x => [x.querySelector('b').textContent, parseFloat(getComputedStyle(x.querySelector('b')).fontSize), parseFloat(getComputedStyle(x.querySelector('small')).fontSize)]), h: bt, rows, th: [...document.querySelectorAll('.premTbl th')].map(x => x.textContent), free: f && f.textContent, best: document.querySelector('.best') && document.querySelector('.best').textContent, eq: [...document.querySelectorAll('.eq')].pop().textContent };
    });
    ok(g.price[0][0] == '$4.99' && g.price[1][0] == '$19.99' && g.price[0][1] >= 14 && g.price[1][1] >= 14, 'B-1098: the price is the large line of each plan (' + JSON.stringify(g.price) + ')');
    ok(Math.abs(g.h[0] - g.h[1]) < 1, 'B-1098: both plan buttons are the same height (' + g.h + ')');
    ok(g.rows.length == 6 && g.th.join() == ',Free,Premium' && /Chapters 4-7/.test(g.rows[1]) && /Daily run, Speed Climb/.test(g.rows[5]), 'B-1109: the Free vs Premium table has its rows: ' + g.rows.length);
    ok(g.best == 'BEST VALUE' && g.eq == 'costs like 4 months of Monthly', 'B-1100: Lifetime is marked Best value, "costs like 4 months of Monthly" (B-1132)');
    ok(g.free == 'Continue free', 'B-1109: Continue free is on the Premium screen');
    ok(/Less than one piano lesson/.test(await txt(p)) && /14-day money-back guarantee/.test(await txt(p)), 'B-1100: "less than one piano lesson" and the 14-day guarantee lines');
    ok(!/never|\bwas \$|hurry|last chance/i.test((await txt(p)).replace(/never offered again/i, '')), 'no fake urgency words, no "was" price');
    // Continue free goes back: to the screen it came from, else the menu
    await p.evaluate(() => __m.openScr('story')); await p.waitForTimeout(300);
    await p.evaluate(() => __m.begin({ mode: 'story', ch: 4, how: 'play' })); await p.waitForTimeout(400);
    ok(await scr(p) == 'Tavi Premium', 'a locked chapter opens the Premium screen from the map');
    await p.click('.premFree'); await p.waitForTimeout(300);
    ok(await scr(p) == 'Story', 'Continue free returns to the story map it came from');
    await p.evaluate(() => { __m.prog.off = { end: 1 }; __m.openScr('premium'); }); await p.waitForTimeout(200); await p.click('.premFree'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.getElementById('menu').hidden), 'Continue free from a Premium screen opened by hand returns to the menu');
    await S.ctx.close();
  }
  { // a guest sees the table and Continue free too (and the sign-in), never a dead end
    const S = await open(b, {}), p = S.p; await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!document.querySelector('.premTbl') && !!document.querySelector('.premFree') && /Sign in with Google/.test(document.getElementById('scrB').textContent)), 'guest: table, sign-in and Continue free');
    await S.ctx.close();
  }

  // ---- B-1159: the free week starts Premium at the checkout ----
  {
    const S = await open(b, {}, { prog: null }), p = S.p;   // a brand new player: the free part only
    ok(await p.evaluate(() => !__m.prog.trial0 && !__m.premium() && __m.offerDue() == ''), 'B-1159: a new player gets no free week by itself, and no offer on the first visit');
    ok(await p.evaluate(() => document.getElementById('trialLine').hidden), 'B-1159: no countdown on the home screen');
    const r = await tryStart(p, LOCKED[0]); ok(r.s == 'Tavi Premium', 'B-1159: chapter 4 opens the Premium screen');
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200); const t = await txt(p);
    ok(/Try Premium free for 7 days/.test(t) && /7 days free, then \$4\.99 a month\. Cancel anytime\./.test(t) && /Sign in with Google/.test(t), 'B-1159: a guest sees the offer with its price, and signs in first');
    await S.ctx.close();
  }
  {
    const S = await open(b, { session: true, premium: { premium: false, trial_used: false } }), p = S.p; await p.waitForFunction(() => __m.premSt.checked, null, { timeout: 10000 });
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200); let t = await txt(p);
    const day = await p.evaluate(() => new Date(Date.now() + 7 * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    ok(/Try Premium free for 7 days/.test(t) && /7 DAYSFREEthen \$4\.99 a monthcancel anytime/.test(t) && !/MONTHLY/.test(t), 'B-1159: the first button is the free week, with the price after it: ' + t.slice(0, 40));
    ok(t.includes('$0 today, $4.99 on ' + day), 'B-1159: the day and the sum of the first payment are written under the buttons (' + day + ')');
    ok(/LIFETIME/.test(t) && /\$19\.99/.test(t), 'B-1159: Lifetime stays a normal purchase');
    await p.click('.premBuy button.go'); await p.waitForFunction(() => window.Paddle && Paddle.opened.length, null, { timeout: 10000 });
    ok(await p.evaluate(() => Paddle.opened[0].items[0].priceId == 'pri_trial' && !!Paddle.opened[0].customData.user_id), 'B-1159: the button opens the checkout with the trial price');
    const exp = new Date(Date.now() + 7 * DAY).toISOString(), on = { premium: true, plan: 'monthly', status: 'trialing', expires_at: exp, ending: false, trial_used: true, founder: false };
    S.o.confirm = { status: 200, body: { ok: true, plan: 'monthly' }, premium: on };
    await p.evaluate(() => Paddle._cb({ name: 'checkout.completed', data: { transaction_id: 'txn_01hv8wptq8987qeqzq7xyl3bnb' } }));
    ok(!/Payment received/.test(await txt(p)), 'B-1159: nothing was paid yet, so the screen does not say so');
    await p.waitForFunction(() => __m.premium(), null, { timeout: 10000 }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !__m.needsPremium({ mode: 'daily' }) || __m.premium()), 'B-1159: everything opens at once');
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(300); t = await txt(p);
    ok(t.includes('Free until ' + day + ', then $4.99 a month') && /Manage subscription/.test(t) && !/renews/.test(t), 'B-1159: the Premium screen says until when it is free and what comes after');
    await p.evaluate(() => { Paddle.opened.length = 0; return __m.payBuy('trial'); }); ok(await p.evaluate(() => !Paddle.opened.length), 'B-1159: no second checkout while the week runs');
    // canceled inside the week: open to its end, and says so; then locked, and no second free week
    S.o.premium = { ...on, ending: true }; await p.evaluate(() => __m.premRestore()); await p.waitForTimeout(300); t = await txt(p);
    ok(t.includes('Free until ' + day + ', then it ends') && await p.evaluate(() => __m.premium()), 'B-1159: canceled inside the week: still open, "then it ends"');
    S.o.premium = { premium: false, trial_used: true }; await p.evaluate(() => __m.premRestore()); await p.waitForTimeout(300); await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200); t = await txt(p);
    ok(!/free for 7 days|7 DAYS|\$0 today/.test(t) && /MONTHLY\$4\.99a month/.test(t), 'B-1159: after the week the account sees the normal monthly price');
    await p.evaluate(() => { Paddle.opened.length = 0; return __m.payBuy('trial'); }); ok(await p.evaluate(() => !Paddle.opened.length), 'B-1159: a second free week is refused');
    await p.click('.premBuy button.ghost'); await p.waitForFunction(() => Paddle.opened.length, null, { timeout: 5000 });
    ok(await p.evaluate(() => Paddle.opened[0].items[0].priceId) == 'pri_month', 'B-1159: the monthly button uses the price without a free week');
    await S.ctx.close();
  }
  { // signing in from the Premium screen comes back to it
    const S = await open(b, { session: true, premium: { premium: false, trial_used: false } }), p = S.p; await p.evaluate(() => sessionStorage.setItem('tavi-prem', '1')); await p.reload();
    await p.waitForFunction(() => window.__m && !document.getElementById('scr').hidden, null, { timeout: 30000 }).catch(() => {});
    ok(await scr(p) == 'Tavi Premium' && await p.evaluate(() => !sessionStorage.getItem('tavi-prem')), 'B-1159: after signing in from the Premium screen the player is back on it, once');
    await S.ctx.close();
  }

  // ---- B-1100: a free week from before B-1159 runs to its end ----
  {
    const S = await open(b, {}, { prog: { trial0: Date.now() - 60000, lk: 1 } }), p = S.p;
    ok(await p.evaluate(() => __m.payOn() && __m.premium() && !__m.premSt.on), 'old free week: access without paying');
    const r = await tryStart(p, LOCKED[0]); ok(r.s != 'Tavi Premium', 'old free week: chapter 4 starts');
    await p.evaluate(() => __m.openScr('story')); await p.waitForTimeout(300);
    ok((await p.evaluate(() => document.querySelectorAll('#scrB .premTag').length)) == 0, 'old free week: no PREMIUM tags on the map');
    await p.evaluate(() => __m.toMenu()); await p.waitForTimeout(200);
    const home = await p.evaluate(() => { const e = document.getElementById('trialLine'); return !e.hidden && e.getClientRects().length ? e.textContent : ''; });
    ok(/^Free Premium ends in 6d 23h$/.test(home), 'old free week: the home screen counts down: "' + home + '"');
    await p.click('#trialLine'); await p.waitForTimeout(300);
    ok(await scr(p) == 'Tavi Premium' && /Your free Premium ends in \d+d \d+h/.test(await txt(p)), 'old free week: the countdown opens the Premium screen, which shows it too');
    for (const [ago, on] of [[6.5, true], [7.01, false]]) {
      await p.evaluate(a => { __m.prog.trial0 = Date.now() - a * 864e5; }, ago);
      ok(await p.evaluate(() => __m.premium()) == on, 'old free week: ' + ago + ' days in, Premium access is ' + on);
    }
    await p.evaluate(() => __m.toMenu()); await p.waitForTimeout(300);
    ok(await scr(p) === false && await p.evaluate(() => document.getElementById('trialLine').hidden), 'old free week over: locked again, no countdown, no screen on its own');
    await S.ctx.close();
  }

  // ---- B-1100 launch bonus + Founder ----
  {
    const S = await open(b, { session: true }), p = S.p; await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 });
    const at = ms => p.evaluate(ms => { const real = window.__realNow || (window.__realNow = Date.now.bind(Date)), off = ms - real(); Date.now = () => real() + off; }, ms);
    const LE = await p.evaluate(() => __m.LAUNCH_END);
    ok(LE == Date.UTC(2026, 11, 31, 21, 59, 0), 'LAUNCH_END is 2026-12-31 23:59 Israel time');
    await at(LE - (3 * 864e5 + 4 * 36e5 + 1000)); await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const e = document.getElementById('premLaunch'); return e && e.textContent; }) == 'Launch bonus ends in 3d 4h', 'launch bonus: the timer counts down to LAUNCH_END ("3d 4h")');
    ok(/Founder badge/.test(await txt(p)) && await p.evaluate(() => !!document.querySelector('.founder.launch img') && document.querySelector('.founder.launch img').naturalWidth > 0), 'launch bonus: the Founder badge is pictured');
    await at(LE - 30 * 60000 - 20000); await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.getElementById('premLaunch').textContent) == 'Launch bonus ends in 30m', 'launch bonus: minutes at the end');
    await at(LE + 1000); await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.getElementById('premLaunch') && !document.querySelector('.founder')) && !/Launch bonus|Founder/.test(await txt(p)), 'after LAUNCH_END: the bonus line, the timer and the badge are gone');
    ok(/Monthly/i.test(await txt(p)) && /\$19\.99/.test(await txt(p)) && !/\$29/.test(await txt(p)), 'after LAUNCH_END: nothing else changes, same prices');
    await S.ctx.close();
  }
  for (const [founder, want] of [[true, true], [false, false]]) {   // the server decides who is a Founder (check-sql.js tests that rule); the page shows what it is told
    const S = await open(b, { session: true, premium: { premium: true, plan: 'lifetime', status: 'active', founder } }), p = S.p;
    await p.waitForFunction(() => __m.premium() && __m.premSt.checked, null, { timeout: 10000 }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!(__m.prog.badges && __m.prog.badges.founder)) == want, 'Founder badge ' + (want ? 'granted when the server says so' : 'not granted for a later buyer'));
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200);
    ok(/Founder/.test(await txt(p)) == want, 'Premium screen: Founder line ' + (want ? 'shown' : 'not shown'));
    if (want) { await p.evaluate(() => __m.openScr('progress')); await p.waitForTimeout(300); ok(await p.evaluate(() => [...document.querySelectorAll('.bdg.got b')].some(x => x.textContent == 'Founder')), 'Progress: the Founder badge is in the list'); }
    await S.ctx.close();
  }

  // ---- B-1109 + B-1100: when Premium is offered automatically ----
  {
    const ch = { 1: { 1: { stars: 3, best: 1 } }, 2: { 1: { stars: 3, best: 1 } }, 3: { 1: { stars: 1, best: 1 } } };
    const S = await open(b, {}, { prog: { lk: 1, played: true, tot: 50, ch: { 1: ch[1] }, off: {} } }), p = S.p;
    ok(await p.evaluate(() => __m.offerDue()) == '', 'no offer after the first boss');
    await p.evaluate(c => { __m.prog.ch = c; }, ch);
    ok(await p.evaluate(() => __m.offerDue()) == 'boss3', 'the offer is due after the chapter 3 boss');
    // never in a run, never in a story scene
    await p.evaluate(() => __m.begin({ mode: 'story', ch: 1, how: 'story' })); await p.waitForTimeout(1500);
    ok(await scr(p) === false && await p.evaluate(() => __m.G.state != 'menu' || !document.getElementById('story').hidden), 'no offer while a story scene or a run is on');
    await p.evaluate(() => { delete __m.prog.offerDay; __m.toMenu(); }); await p.waitForTimeout(400);
    ok(await scr(p) == 'Tavi Premium' && /Try Premium free for 7 days/.test(await txt(p)) && /Continue free/.test(await txt(p)), 'back on the menu: the free week is offered, with Continue free');
    await p.click('.premFree'); await p.waitForTimeout(400);
    ok(await scr(p) === false && await p.evaluate(() => !document.getElementById('menu').hidden), 'Continue free goes to the menu');
    await p.evaluate(() => { delete __m.prog.offerDay; __m.toMenu(); }); await p.waitForTimeout(400);
    ok(await scr(p) === false, 'the offer is never shown a second time by itself');
    await S.ctx.close();
  }
  {
    // the high point: the chapter 3 boss is down, the free week is over: the chapter 4 teaser
    const S = await open(b, {}, { prog: { ...OLD(), ch: { 1: { 1: { stars: 3, best: 1 } }, 2: { 1: { stars: 3, best: 1 } }, 3: { 1: { stars: 2, best: 1 } } }, off: { end: 1, d0: 1 } } }), p = S.p;
    await p.evaluate(() => __m.toMenu()); await p.waitForTimeout(400);
    const t = await txt(p);
    ok(await scr(p) == 'Tavi Premium' && /Next: Chapter 4/.test(t) && /Sevenths City|Chapter 4, /i.test(t) && /Boss: /.test(t) && /You learn: /.test(t), 'boss 3: the Premium screen shows the chapter 4 teaser (world, boss, chords): ' + t.slice(0, 160).replace(/\s+/g, ' '));
    ok(await p.evaluate(() => __m.prog.off.b3 == 1), 'boss 3: the offer is remembered');
    // tapping Next: Chapter 4 (a locked item) shows the teaser too
    await p.evaluate(() => { __m.toMenu(); __m.begin({ mode: 'story', ch: 4, how: 'story' }); }); await p.waitForTimeout(400);
    ok(/Next: Chapter 4/.test(await txt(p)), 'a tap on chapter 4 shows the teaser as well');
    await S.ctx.close();
  }
  {
    // inside the free week the boss 3 results say so instead of a paywall
    const S = await open(b, {}, { prog: { trial0: Date.now() - 2 * DAY, lk: 1, played: true, ch: { 1: { 1: { stars: 3, best: 1 } }, 2: { 1: { stars: 3, best: 1 } } }, off: { d0: 1 } } }), p = S.p;
    ok(await p.evaluate(() => __m.offerDue()) == '', 'boss 3 inside the free week: no paywall offer is due');
    const msg = await p.evaluate(() => { const G = __m.G; G.mode = 'story'; G.chap = __m.CH ? { n: 3, title: '', ...{} } : { n: 3 }; G.tier = 1; G.stats = { ok: 10, miss: 0 }; G.score = 100; G.run = {}; try { __m.endPanel('100'); } catch (e) { return 'ERR ' + e.message; } return document.getElementById('oX').textContent; });
    ok(/Chapter 4 is in your free week: \d+d \d+h left\./.test(msg), 'boss 3 inside the free week: "Chapter 4 is in your free week: N days left" on the results: ' + String(msg).slice(0, 120));
    await S.ctx.close();
  }

  // ---- B-1154: the Premium player's screen and home line fit without scrolling; a booked cancel says "ends", not "renews" ----
  await sideBySide([[1280, 720], [960, 640], [844, 390], [667, 375], [430, 932], [375, 667], [320, 568]], async ([w, h]) => {
    const S = await open(b, { session: true, premium: { premium: true, plan: 'monthly', status: 'active', ending: w == 320, expires_at: '2027-01-24T16:24:19Z', founder: true } }, { vw: w, vh: h, prog: { ...OLD(), trial0: Date.now() - DAY, off: { d0: 1 } } }), p = S.p;
    await p.waitForFunction(() => __m.premSt.on, null, { timeout: 10000 }); await p.evaluate(() => __m.toMenu()); await p.waitForTimeout(400);
    const fits = sel => p.evaluate(s => { const q = document.querySelector(s); return q.scrollHeight <= q.clientHeight + 1 && q.scrollWidth <= q.clientWidth + 1; }, sel);
    ok(await p.textContent('#trialLine') == 'Premium' && await fits('#menu .panel'), 'B-1154 ' + w + 'x' + h + ': the home screen says Premium and fits');
    await offFrame(p, 'home of a Premium player ' + w + 'x' + h);
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(300);
    ok(await fits('#scr .panel') && (w == 320 ? / ends /.test(await txt(p)) : / renews /.test(await txt(p))), 'B-1154 ' + w + 'x' + h + ': the Premium screen fits, with the right date line');
    await offFrame(p, 'Premium bought ' + w + 'x' + h);
    await p.screenshot({ path: path.resolve(SHOTS, 'premium-' + w + 'x' + h + '.png') });
    await S.ctx.close();
  });

  // ---- B-1157: links from our posts: the discount code reaches the checkout, the network reaches the visit event, unknown values are ignored ----
  {
    const S = await open(b, { session: true }), p = S.p;
    await p.goto(URL + '?code=tavi10&s=ig'); await p.waitForFunction(() => window.__m && __m.cloudSt.user && __m.premSt.checked, null, { timeout: 30000 });
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(200);
    ok(/10% off with code TAVI10\./.test(await txt(p)), 'B-1157: the Premium screen names the code from the link');
    await p.evaluate(() => __m.payBuy('monthly')); await p.waitForFunction(() => window.Paddle && Paddle.opened.length, null, { timeout: 10000 });
    ok(await p.evaluate(() => Paddle.opened[0].discountCode) == 'TAVI10', 'B-1157: the checkout opens with the code');
    await p.waitForTimeout(3500);
    ok(S.events.some(e => e.kind == 'visit' && e.data.src == 'ig'), 'B-1157: the visit says which network it came from');
    await p.goto(URL + '?code=FREE100&s=%3Cb%3E'); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
    ok(await p.evaluate(() => localStorage.getItem('tavi-code') == 'TAVI10' && localStorage.getItem('tavi-src') == 'ig'), 'B-1157: an unknown code or source changes nothing');
    await S.ctx.close();
    const N = await open(b, { session: true }); await N.p.waitForFunction(() => __m.premSt.checked); await N.p.evaluate(() => __m.payBuy('monthly')); await N.p.waitForFunction(() => window.Paddle && Paddle.opened.length, null, { timeout: 10000 });
    ok(await N.p.evaluate(() => !('discountCode' in Paddle.opened[0])), 'B-1157: no link, no code'); await N.ctx.close();
  }

  // ---- layout ----
  await sideBySide([[320, 640], [375, 700], [430, 900], [1280, 800]], async ([w, h]) => {
    const S = await open(b, { session: true }, { vw: w, vh: h }), p = S.p;
    await p.waitForFunction(() => __m.cloudSt.user, null, { timeout: 10000 });
    await p.evaluate(() => __m.openScr('premium')); await p.waitForTimeout(300);
    const bad = await p.evaluate(() => { const out = []; for (const e of document.querySelectorAll('#scrB button, #scrB p, #scrB li')) { if (e.scrollWidth > e.clientWidth + 1) out.push(e.textContent.slice(0, 30)); const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) out.push('off:' + e.textContent.slice(0, 30)); } return out.concat(document.documentElement.scrollWidth > innerWidth ? ['page scrolls sideways'] : []); });
    ok(!bad.length, 'layout ' + w + 'x' + h + ': Premium screen fits' + (bad.length ? ' (' + bad.join(' | ') + ')' : ''));
    const pr = await p.evaluate(() => { const f = document.querySelector('.premFree').getBoundingClientRect(), pb = document.querySelector('.premBuy').getBoundingClientRect(), t = document.querySelector('.premTbl').getBoundingClientRect(); return { free: Math.round(f.bottom), buy: Math.round(pb.bottom), tbl: Math.round(t.bottom), px: parseFloat(getComputedStyle(document.querySelector('.premBuy .plan b')).fontSize), pw: [...document.querySelectorAll('.premBuy .plan b')].every(x => x.scrollWidth <= x.parentElement.clientWidth + 1) }; });
    ok(pr.pw && pr.px >= 14, 'layout ' + w + 'x' + h + ': the prices are large (' + pr.px + 'px) and fit their buttons');
    ok(pr.buy <= h && pr.free <= h, 'layout ' + w + 'x' + h + ': the table, both prices and Continue free are on the first screen without scrolling (Continue free ends at ' + pr.free + ' of ' + h + ')');
    await p.screenshot({ path: path.resolve(__dirname, '..', '..', 'screens', 'premium-' + w + '.png') });
    await p.screenshot({ path: path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1098', 'premium-' + w + '.png') });
    await S.ctx.close();
  });

  // B-1126: bigger readable text must not bring scrolling back: the Premium screen and the home screen fit without scrolling (Matan asked for this explicitly) at every size that matters
  await sideBySide([[1280, 720], [960, 640], [844, 390], [667, 375], [430, 932], [375, 667], [320, 568]], async ([w, h]) => {
    for (const [what, prog, used] of [['free week used', { ...OLD(), off: { end: 1, d0: 1, b3: 1 }, offerDay: Math.floor(Date.now() / DAY) }, true], ['free week offered', { ...OLD(), off: { b3: 1 } }, false], ['free week offered, chapter 4', { ...OLD(), off: { b3: 1 } }, false], ['inside an old free week', { trial0: Date.now() - 4 * DAY + 3600000, lk: 1, played: true, tot: 50, off: { b3: 1 } }, false]]) {
      const S = await open(b, { session: true, premium: { premium: false, trial_used: used } }, { vw: w, vh: h, prog }), p = S.p;
      await p.waitForFunction(() => __m.cloudSt.user && __m.premSt.checked, null, { timeout: 10000 });
      await p.evaluate(() => { __m.toMenu(); }); await p.waitForTimeout(400);
      const hm = await p.evaluate(() => { const pn = document.querySelector('#menu .panel'); return { vis: !document.getElementById('menu').hidden, sh: pn.scrollHeight, ch: pn.clientHeight }; });
      ok(!hm.vis || hm.sh <= hm.ch + 1, 'no scroll ' + w + 'x' + h + ' (' + what + '): the home screen fits (' + hm.sh + ' <= ' + hm.ch + ')');
      await p.evaluate(c4 => c4 ? __m.begin({ mode: 'story', ch: 4, how: 'play' }) : __m.openScr('premium'), /chapter 4/.test(what)); await p.waitForTimeout(400);
      await offFrame(p, 'Premium ' + w + 'x' + h + ' (' + what + ')');
      const pm = await p.evaluate(() => { const pn = document.querySelector('#scr .panel'); return { sh: pn.scrollHeight, ch: pn.clientHeight, t: document.getElementById('scrT').textContent }; });
      ok(pm.t == 'Tavi Premium' && pm.sh <= pm.ch + 1, 'no scroll ' + w + 'x' + h + ' (' + what + '): the Premium screen fits (' + pm.sh + ' <= ' + pm.ch + ')');
      if (/offered/.test(what)) await p.screenshot({ path: path.resolve(WEEK, (/chapter 4/.test(what) ? 'chapter4-' : 'offer-') + w + 'x' + h + '.png') });
      if (what == 'free week used') await p.screenshot({ path: path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1126', 'premium-' + w + 'x' + h + '.png') });
      await S.ctx.close();
    }
  });

  // the countdown of an old free week fits on the home screen (B-1100)
  await sideBySide([[320, 640], [375, 700], [430, 900], [1280, 800]], async ([w, h]) => {
    const S = await open(b, {}, { vw: w, vh: h, prog: { trial0: Date.now() - 4 * DAY + 3600000, lk: 1 } }), p = S.p; await p.evaluate(() => __m.toMenu()); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const e = document.getElementById('trialLine'), q = e.getBoundingClientRect(), pn = document.querySelector('#menu .panel').getBoundingClientRect(); return { t: e.textContent, over: e.scrollWidth > e.clientWidth + 1 || q.right > pn.right + 1 || q.left < pn.left - 1, vis: !e.hidden && q.height > 0, side: document.documentElement.scrollWidth > innerWidth }; });
    ok(r.vis && !r.over && !r.side && /ends in 3d \d+h/.test(r.t), 'layout ' + w + 'x' + h + ': the home screen free-week line fits: "' + r.t + '"');
    await S.ctx.close();
  });

  await b.close();
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  console.log(fails.length ? fails.length + ' premium check(s) failed' : 'premium: all checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
