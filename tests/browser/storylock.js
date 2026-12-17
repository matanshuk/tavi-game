// Story map locks (B-1099): chapters and stages open one after another; existing saves keep what they reached; admins can still visit; one lock rule (progress first, then Premium).
//  empty storage: only chapter 1 stage 1 is playable; clearing it opens stage 2, ...; the boss opens after stage 3; beating boss 1 opens chapter 2; chapter 3 beaten opens chapter 4
//  a save from before the rule (no prog.lk): a chapter that was played stays open; a locked pin says only the first reason ("Beat the boss of chapter N first" / "Clear stage K first")
//  Premium sits on top: with payments on and no Premium, a progress-open chapter 4 pin opens the Premium screen; a progress-locked chapter 4 pin says the progress reason, not Premium
//  admins keep "Visit anyway"; the stage clear hook is in stageDone
// Usage: node tests/browser/storylock.js
require('./guard');
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const mock = require('./cloudMock');
const URL = 'file://' + path.resolve(__dirname, '..', '..', 'index.html');
const fails = [], errs = [];
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg); };
const OPT = { input: 'keys', tier: 1, onb: true, tips: { off: 1 } };
const PAY = { mode: 'live', env: 'sandbox', token: 'test_token', price: { monthly: 'pri_month', lifetime: 'pri_life' }, label: { monthly: '$4.99 a month', lifetime: '$19.99 once, forever' } };
async function open(b, { prog = null, admin = false, pay = false, vw = 400, vh = 800 } = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh } });
  const S = await mock.install(ctx, admin ? { session: true, admin: true } : {});
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(([opt, prog, pay]) => { if (pay) window.__TAVI_PAY = pay; localStorage.setItem('tavi-ch1', JSON.stringify(opt)); if (prog) localStorage.setItem('tavi-ch1-prog', JSON.stringify(prog)); }, [OPT, prog, pay ? PAY : null]);
  await p.goto(URL); await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
  if (admin) await p.waitForFunction(() => __m.cloudSt.admin, null, { timeout: 10000 });
  S.p = p; S.ctx = ctx; return S;
}
// which pins are open: ["1.1","1.2",...] ("n.k", k=4 is the boss)
const openPins = p => p.evaluate(() => { __m.openScr('story'); return [...document.querySelectorAll('#scrB .nd')].map((e, i) => [e, Math.floor(i / 4) + 1, i % 4 + 1]).filter(([e]) => !e.classList.contains('lk')).map(([, n, k]) => n + '.' + k); });
const pinText = (p, n, k) => p.evaluate(([n, k]) => { const e = document.querySelectorAll('#scrB .nd')[(n - 1) * 4 + k - 1]; e.click(); const i = document.querySelector('#scrB .jinfo'); return { t: i.textContent, hidden: i.hidden, state: __m.G.state, premium: document.getElementById('scrT').textContent }; }, [n, k]);
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  {
    const S = await open(b), p = S.p;
    ok((await openPins(p)).join() == '1.1', 'empty storage: only chapter 1 stage 1 is playable: ' + (await openPins(p)).join());
    const t = await pinText(p, 1, 2); ok(!t.hidden && /Clear stage 1 first/.test(t.t) && t.state == 'menu', 'locked stage 2 says "Clear stage 1 first" and starts nothing: ' + t.t.replace(/\s+/g, ' '));
    const t2 = await pinText(p, 2, 1); ok(/Beat the boss of chapter 1 first/.test(t2.t), 'locked chapter 2 says "Beat the boss of chapter 1 first"');
    const t3 = await pinText(p, 4, 1); ok(/Beat the boss of chapter 3 first/.test(t3.t) && !/Premium/i.test(t3.t), 'chapter 4 (no Premium needed yet): the progress reason only');
    await p.evaluate(() => { __m.G.mode = 'story'; __m.stageCleared(1, 0); });
    ok((await openPins(p)).join() == '1.1,1.2', 'stage 1 cleared opens stage 2: ' + (await openPins(p)).join());
    await p.evaluate(() => __m.stageCleared(1, 1));
    const t4 = await pinText(p, 1, 4); ok(/Clear stage 3 first/.test(t4.t), 'the boss pin says "Clear stage 3 first" after stage 2');
    await p.evaluate(() => __m.stageCleared(1, 2));
    ok((await openPins(p)).join() == '1.1,1.2,1.3,1.4', 'stage 3 cleared opens the boss');
    await p.evaluate(() => { __m.prog.ch[1] = { 1: { stars: 2, best: 1 } }; });
    ok((await openPins(p)).join() == '1.1,1.2,1.3,1.4,2.1', 'boss 1 beaten opens chapter 2 stage 1 only: ' + (await openPins(p)).join());
    ok(await p.evaluate(() => !!__m.prog.lk && __m.prog.sc[1] == 3), 'progress is saved in prog.sc and the save is marked prog.lk');
    // the saved progress survives a reload
    await S.ctx.close();
  }
  {
    const S = await open(b, { prog: { lk: 1, ch: { 1: { 1: { stars: 3, best: 1 } }, 2: { 1: { stars: 1, best: 1 } }, 3: { 1: { stars: 2, best: 1 } } } } }), p = S.p;
    const o = await openPins(p);
    ok(o.includes('4.1') && !o.includes('4.2') && !o.includes('5.1') && ['1.4', '2.4', '3.4'].every(x => o.includes(x)), 'saved progress with chapter 3 beaten opens chapter 4 stage 1: ' + o.join());
    await S.ctx.close();
  }
  {
    // an older save (no prog.lk) keeps what it reached: a chapter it played is open to the boss; a chapter it never saw is locked
    const S = await open(b, { prog: { played: true, tot: 90, told: { 1: 1, 2: 1 }, ch: { 1: { 1: { stars: 3, best: 1 } } } } }), p = S.p;
    const o = await openPins(p);
    ok(['2.1', '2.2', '2.3', '2.4'].every(x => o.includes(x)) && !o.includes('3.1'), 'an older save keeps chapter 2 open (it had played it): ' + o.join());
    const t = await pinText(p, 3, 1); ok(/Beat the boss of chapter 2 first/.test(t.t), 'and chapter 3 is locked with the first reason');
    await S.ctx.close();
  }
  {
    // a new player who watched the chapter 1 story is not treated as an old save
    const S = await open(b), p = S.p;
    await p.evaluate(() => { __m.prog.told = { 1: 1 }; });
    ok((await openPins(p)).join() == '1.1', 'a new player who only saw the story still has stage 1 only');
    await S.ctx.close();
  }
  {
    // one lock rule: progress first, then Premium
    const S = await open(b, { pay: true, prog: { lk: 1, trial0: Date.now() - 30 * 864e5, ch: { 1: { 1: { stars: 3, best: 1 } }, 2: { 1: { stars: 3, best: 1 } } } } }), p = S.p;
    await openPins(p); const t = await pinText(p, 4, 1); ok(/Beat the boss of chapter 3 first/.test(t.t) && t.premium == 'Story', 'chapter 4 not reached: says the progress reason, not Premium');
    await p.evaluate(() => { __m.prog.ch[3] = { 1: { stars: 1, best: 1 } }; });
    await openPins(p);
    const t2 = await pinText(p, 4, 1); ok(!t2.hidden && /Chapter 4/.test(t2.t) && !/locked/.test(t2.t), 'chapter 4 reached: the pin opens its normal info (no progress lock)');
    await p.evaluate(() => document.querySelector('#scrB .jinfo .acts button').click()); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.getElementById('scrT').textContent) == 'Tavi Premium', 'then Play opens the Premium screen (progress is checked first, Premium on top)');
    await S.ctx.close();
  }
  {
    const S = await open(b, { admin: true }), p = S.p;
    await openPins(p); const t = await pinText(p, 2, 1);
    ok(/Visit anyway/.test(t.t), 'admin: a locked pin offers "Visit anyway"');
    await p.evaluate(() => [...document.querySelectorAll('#scrB .jinfo button')].find(x => x.textContent == 'Visit anyway').click()); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => __m.G.ch == 2 && __m.G.mode == 'story'), 'admin: Visit anyway starts the locked chapter');
    await S.ctx.close();
  }
  {
    const S = await open(b, { vw: 320, vh: 640 }), p = S.p; await openPins(p); await p.waitForTimeout(400);
    const bad = await p.evaluate(() => { document.querySelectorAll('#scrB .nd')[1].click(); const i = document.querySelector('#scrB .jinfo'), r = i.getBoundingClientRect(); return [i.scrollWidth > i.clientWidth + 1, r.right > innerWidth + 1, r.left < -1, document.documentElement.scrollWidth > innerWidth]; });
    ok(!bad.some(Boolean), 'the lock message fits at 320 px');
    const dir = path.resolve(__dirname, '..', '..', 'docs', 'qa', 'items', 'B-1099'); fs.mkdirSync(dir, { recursive: true });
    await p.evaluate(() => { document.querySelector('#scrB .jinfo').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(dir, 'locked-pin-320.png') });
    await S.ctx.close();
  }
  { // the hook: stageDone records the cleared stage
    const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'src', 'js', '80-flow.js'), 'utf8');
    ok(/function stageDone\(\)\{[^]*?cloudStageClear\(\);stageCleared\(G\.ch,G\.stage\);/.test(src), 'stageDone() calls stageCleared(G.ch, G.stage)');
  }
  await b.close();
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  console.log(fails.length ? fails.length + ' story lock check(s) failed' : 'story lock: all checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
