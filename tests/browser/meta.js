// The new layer (B-1140 to B-1146), with the fake Supabase (cloudMock.js) and its fake Realtime:
//  - only an admin has the button; a guest, a player and an admin with it off see nothing new, count nothing and send nothing
//  - XP for right chords and a first stage, levels pay coins, the same stage pays less; quests, the swap, the box, a streak freeze
//  - the shop: try on, buy, wear (the hero is drawn in it), not enough coins, a test coin pack
//  - the race: a link from a friend, an automatic opponent when nobody answers, a live room between two pages, a player leaving, "Find a player" between two pages
//  - invite and room links, the league, no sideways scroll on the new screens
// Usage: node tests/browser/meta.js [part]     parts: gate | play | shop | race | live
require('./guard');
const path = require('path'), { chromium } = require('playwright'), mock = require('./cloudMock');
const URL_ = 'file://' + path.resolve(__dirname, '..', '..', 'index.html');
const fails = [], errs = [], only = process.argv[2];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
let b;
async function open(o = {}, st = {}, url = URL_) {
  const ctx = await b.newContext({ viewport: o.size || { width: 844, height: 390 } }), S = await mock.install(ctx, { session: true, admin: true, ...o });
  await ctx.addInitScript(([opt, prog]) => { if (localStorage.getItem('t-set')) return; localStorage.setItem('t-set', 1); localStorage.setItem('tavi-ch1', JSON.stringify({ input: 'keys', tier: 0, onb: true, goal: 40, preview: true, tips: { off: 1 }, ...opt })); localStorage.setItem('tavi-ch1-prog', JSON.stringify({ played: true, told: { 1: 1 }, ...prog })); }, [st.opt || {}, st.prog || {}]);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(url);
  await p.waitForFunction(() => window.__m && !document.documentElement.classList.contains('boot'), null, { timeout: 30000 });
  if (!o.noWal) await p.waitForFunction(() => __m.WAL, null, { timeout: 15000 });
  return { p, S, ctx };
}
// answer the front sign with its own notes
const playOne = p => p.evaluate(async () => { const f = __m.front(); if (!f || __m.G.armed !== f) return false; const k = f.ch.pcs.map(x => 60 + x); if (f.ch.bass != null) k.unshift(36 + f.ch.bass); k.forEach(m => __m.press(m)); await new Promise(r => setTimeout(r, 70)); k.forEach(m => __m.release(m)); return true; });
async function playN(p, n, get) { for (const t = Date.now(); Date.now() - t < 45000 && await p.evaluate(get) < n;) { await playOne(p); await p.waitForTimeout(60); } }
const inRace = p => p.waitForFunction(() => __m.RACE && __m.RACE.st === 'run', null, { timeout: 20000 });
const finish = p => p.evaluate(() => { __m.RACE.t0 -= 60000; });
const shown = p => p.waitForFunction(() => !document.getElementById('over').hidden, null, { timeout: 15000 });

const parts = {
  async gate() {
    const vis = p => p.evaluate(() => ({ on: __m.metaOn(), btn: !document.getElementById('pvBtn').hidden, bar: !document.getElementById('metaBar').hidden }));
    for (const [name, o, st] of [['a guest', { session: false, admin: false }], ['a signed-in player', { admin: false }], ['an admin with it off', {}, { opt: { preview: false } }]]) {
      const { p, S, ctx } = await open({ ...o, noWal: true }, st); await p.waitForTimeout(900); const v = await vis(p);
      ok(!v.on && !v.bar && v.btn === (name === 'an admin with it off'), name + ': nothing new shows' + (v.btn ? ', only the button' : '') + ' ' + JSON.stringify(v));
      await p.evaluate(() => __m.begin({ mode: 'story', ch: 1, how: 'play', stage: 0 })); await p.waitForFunction(() => __m.G.state === 'play'); await playN(p, 2, () => __m.G.stats.ok);
      const r = await p.evaluate(() => [__m.G.stats.ok, __m.prog.xp, __m.prog.q]); ok(r[0] >= 2 && r[1] == null && r[2] == null && !S.metaCalls.length, name + ': no XP, no quests, no calls');
      if (name === 'an admin with it off') { await p.evaluate(() => __m.toMenu()); await p.click('#pvBtn'); await p.waitForFunction(() => __m.WAL); const w = await vis(p); ok(w.on && w.bar, 'the button turns it on'); await p.click('#pvBtn'); const z = await vis(p); ok(!z.on && !z.bar, 'and off again'); }
      await ctx.close();
    }
    for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 667, height: 375 }, { width: 1280, height: 720 }]) {
      const { p, ctx } = await open({ size, meta: { coins: 12345, items: ['kit_gold'] } });
      for (const big of [false, true]) { await p.evaluate(x => document.documentElement.classList.toggle('big', x), big);
        for (const k of ['menu', 'club', 'shop', 'online', 'league']) { await p.evaluate(k => k === 'menu' ? __m.toMenu() : __m.openScr(k), k); await p.waitForTimeout(150);
          const r = await p.evaluate(k => { const P = document.querySelector((k === 'menu' ? '#menu' : '#scr') + ' .panel'), R = P.getBoundingClientRect(), out = []; for (const e of P.querySelectorAll('button,b,small,em,p,h2,input,.lgRow')) { const q = e.getBoundingClientRect(); if (q.width && (q.left < R.left - 1 || q.right > R.right + 1)) out.push(e.className || e.textContent.slice(0, 20)); if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).display !== 'inline') out.push('cut: ' + e.textContent.slice(0, 24)); if (e.textContent && !e.children.length && parseFloat(getComputedStyle(e).fontSize) < 12) out.push('small: ' + e.textContent.slice(0, 20)); } return out; }, k);
          ok(!r.length, size.width + 'x' + size.height + (big ? ' large text' : '') + ' ' + k + ': everything inside, readable ' + r.slice(0, 4).join(' | ')); } }
      await ctx.close(); }
  },
  async play() {
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
    const { p, S, ctx } = await open({ box: { freeze: true, item: 'e_lime' } }, { prog: { xp: 57 } });
    await p.evaluate(() => { const q = __m.qToday(); q.i = { play: 'n20', skill: 'cb10', learn: 'root6' }; __m.begin({ mode: 'story', ch: 1, how: 'play', stage: 0 }); });
    await p.waitForFunction(() => __m.G.state === 'play'); await playN(p, 5, () => __m.G.stats.ok);
    let r = await p.evaluate(() => ({ xp: __m.prog.xp, l: __m.xpLevel(__m.prog.xp), q: __m.qList().map(x => x.at), wk: Object.values(__m.prog.wx)[0], ok: __m.G.stats.ok }));
    ok(r.xp > 60 && r.l === 2 && Math.abs(r.wk - (r.xp - 57)) < .1, 'right chords pay XP and the week counts them ' + JSON.stringify(r));
    ok(r.q[0] === r.ok && r.q[1] >= 5 && r.q[2] >= 2, 'the quests move ' + r.q);
    await p.waitForFunction(() => __m.WAL.coins === 50, null, { timeout: 5000 }); ok(true, 'level 2 pays 50 coins');
    const x0 = await p.evaluate(() => { const x = __m.prog.xp; __m.G.stage = 0; __m.stageDone(); return x; }); r = await p.evaluate(() => __m.prog.xp); ok(r - x0 >= 20, 'the first clear of a stage pays 20 XP');
    await p.waitForTimeout(300); r = await p.evaluate(() => { __m.toMenu(); return __m.begin({ mode: 'story', ch: 1, how: 'play', stage: 0 }); }); await p.waitForFunction(() => __m.G.state === 'play');
    const a = await p.evaluate(() => __m.prog.xp); await playN(p, 1, () => __m.G.stats.ok); r = await p.evaluate(() => [__m.prog.xp, __m.G.stats.ok]); ok(r[0] - a > 0 && (r[0] - a) / r[1] < .6, 'the same stage again today pays half ' + (r[0] - a));
    await p.evaluate(() => { __m.metaEv('chord', 20); __m.metaEv('combo', 10); }); await p.evaluate(() => __m.toMenu()); await p.click('#metaBar');
    ok(await p.locator('.quest.done').count() === 2 && await p.locator('[data-box=box]').isDisabled(), 'two of three done: the box stays shut');
    await p.click('.qSwap'); ok(await p.locator('.qSwap').count() === 0 && await p.evaluate(() => __m.qToday().i.learn !== 'root6'), 'one swap a day');
    await p.evaluate(() => { const o = __m.qList()[2]; __m.metaEv(o.ev, 99); __m.metaDraw(); }); await p.click('[data-box=box]'); await p.waitForFunction(() => !document.getElementById('celO').hidden);
    r = await p.evaluate(() => [document.getElementById('celS').textContent, __m.WAL.freezes, __m.WAL.items]); ok(/\+30 coins/.test(r[0]) && /Lime/.test(r[0]) && r[1] === 1 && r[2].includes('e_lime'), 'the box: ' + r[0]);
    await p.click('#celGo'); ok(await p.locator('[data-box=box]').isDisabled(), 'one box a day'); await ctx.close();
    // the freeze: played up to 3 days ago, two missed days
    const days = {}; for (let d = day - 6; d <= day - 3; d++) days[d] = { n: 40, ok: 40 };
    const f = await open({ meta: { freezes: 1 } }, { prog: { days } }); await f.p.waitForFunction(() => __m.prog.frz, null, { timeout: 5000 });
    r = await f.p.evaluate(() => [__m.bstate(), __m.WAL.freezes]); ok(r[0].n === 4 && r[0].st === 'frozen' && r[1] === 0, 'a streak freeze covers the second missed day, the streak keeps its real length ' + JSON.stringify(r)); await f.ctx.close();
    const g = await open({ meta: { freezes: 0 } }, { prog: { days } }); await g.p.waitForTimeout(500); r = await g.p.evaluate(() => __m.bstate()); ok(r.st === 'out', 'without a freeze the streak ends as before'); await g.ctx.close();
  },
  async shop() {
    const { p, S, ctx } = await open({ meta: { coins: 320 } }); await p.evaluate(() => __m.openScr('shop'));
    const it = id => p.locator('[data-item=' + id + ']'); await it('kit_dusk').locator('canvas').click(); ok(await it('kit_dusk').evaluate(e => e.classList.contains('sel')), 'a tap tries it on, buys nothing'); ok(await p.evaluate(() => __m.WAL.coins) === 320, 'trying on is free');
    await it('kit_gold').locator('button').click(); await p.waitForFunction(() => /Not enough/.test(document.getElementById('shopMsg').textContent)); ok(true, 'too few coins: it says so');
    await it('kit_dusk').locator('button').click(); await p.waitForFunction(() => __m.WAL.items.includes('kit_dusk')); await it('kit_dusk').locator('button', { hasText: 'Wear' }).click(); await p.waitForFunction(() => __m.WAL.skin === 'kit_dusk');
    const px = await p.evaluate(() => { const n = __m.heroSkin('h_idle'), c = n => { const i = __m.im[n], k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const x = k.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, 92, 92).data; let o = 0, v = 0; for (let q = 0; q < d.length; q += 4) { if (!d[q + 3]) continue; if (d[q] > 180 && d[q + 2] < 40) o++; if (d[q + 2] > d[q + 1] + 40 && d[q] > 60) v++; } return [o, v]; }; return [n, c('h_idle'), c(n)]; });
    ok(px[0] === 'h_idle@kit_dusk' && px[1][0] > 100 && px[2][0] < 5 && px[2][1] > 100, 'the hero is drawn with violet hair, no orange left ' + JSON.stringify(px));
    const c0 = await p.evaluate(() => __m.WAL.coins); await p.locator('.packs button').first().click(); await p.waitForFunction(c => __m.WAL.coins === c + 100, c0); ok(true, 'a test coin pack adds coins');
    ok(await it('kit_duet').locator('button').count() === 0 && await it('kit_night').locator('button').count() === 0, 'the invite and box looks have no price');
    await p.evaluate(() => __m.openScr('league')); await p.waitForSelector('.lgRow'); ok(await p.locator('.lgRow.me').count() === 2, 'the league shows both tables with me in them');
    await p.click('.lgLeave'); await p.waitForFunction(() => /not in the league/.test(document.getElementById('lgBox').textContent)); ok(true, 'leaving the league'); await ctx.close();
  },
  async race() {
    const code = await (async () => { const { p, ctx } = await open(); const c = await p.evaluate(() => __m.raceCode({ seed: 99, tier: 0, inp: 'keys', a: 7, b: 8, skin: 'kit_frost', r: [20, 45, 80] })); await ctx.close(); return c; })();
    const { p, ctx } = await open({}, {}, URL_ + '?race=' + code); await p.waitForSelector('.raceVs'); ok(/3 chords in a minute/.test(await p.textContent('.raceVs')) && !(await p.evaluate(() => location.search)), 'a friend\'s link opens the challenge and leaves the address bar');
    await p.locator('#scrB .go').click(); await p.waitForFunction(() => __m.RACE && __m.RACE.st === 'count'); await playOne(p); ok(await p.evaluate(() => __m.RACE.me.length) === 0, 'nothing counts before the start');
    await inRace(p); await playN(p, 5, () => __m.RACE.me.length); let r = await p.evaluate(() => ({ me: __m.RACE.me, on: __m.RACE.on, hud: document.getElementById('raceMe').textContent, miss: __m.G.stats.miss })); ok(r.me.length === 5 && r.miss === 0, 'right chords count ' + JSON.stringify(r));
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/race.png' });
    await finish(p); await shown(p); r = await p.evaluate(() => [document.getElementById('oT').textContent, document.getElementById('oS').textContent, !!document.getElementById('xpRes')]); ok(r[0] === 'You win!' && /got 3, you got 5/.test(r[1]) && r[2], 'the result: ' + r.join(' / '));
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/result.png' });
    await p.click('#raceShare'); await p.waitForFunction(() => __m.linkLast); r = await p.evaluate(() => __m.raceRead(new URL(__m.linkLast).searchParams.get('race'))); ok(r && r.seed === 99 && r.r.length === 5, 'my run goes into a link of its own');
    // nobody around: an opponent joins by itself, and the page never says what it is
    await p.evaluate(() => { __m.toMenu(); __m.openScr('online'); }); await p.click('.raceFindBtn'); await p.waitForSelector('#raceFind'); await p.waitForFunction(() => __m.RACE && __m.RACE.kind === 'auto', null, { timeout: 12000 }); await inRace(p);
    r = await p.evaluate(() => ({ n: __m.RACE.opp.r.length, name: document.getElementById('raceOpN').textContent, bot: /\b(bot|computer|CPU)\b/i.test(document.body.innerText) })); ok(r.n >= 4 && r.n <= 40 && /^\w+ \w+$/.test(r.name) && !r.bot, 'an opponent after the search ' + JSON.stringify(r));
    await finish(p); await shown(p); await p.click('#raceAgain'); await p.waitForFunction(() => __m.RACE && !__m.RACE.shown); ok(true, 'rematch'); await p.evaluate(() => __m.toMenu()); ok(await p.evaluate(() => !__m.RACE && document.getElementById('raceHud').hidden), 'leaving ends the race'); await ctx.close();
    const i = await open({}, {}, URL_ + '?inv=ABCDEF12'); await i.p.waitForSelector('.raceMsg'); ok(/You joined/.test(await i.p.textContent('.raceMsg')) && i.S.metaCalls.some(c => c[0] === 'meta_join' && c[1].p_code === 'ABCDEF12'), 'an invite link joins the friend'); await i.ctx.close();
  },
  async live() {
    const hub = new Map(), A = await open({ hub, meta: { na: 0, nb: 0 } }); await A.p.evaluate(() => __m.openScr('online')); await A.p.click('text=Open a room'); await A.p.waitForSelector('.roomCode'); const code = await A.p.textContent('.roomCode');
    const B = await open({ hub, meta: { na: 10, nb: 10, skin: 'kit_gold' } }, {}, URL_ + '?room=' + code); await Promise.all([inRace(A.p), inRace(B.p)]);
    let r = await Promise.all([A.p, B.p].map(p => p.evaluate(() => [__m.RACE.seed, __m.RACE.opp.a, __m.front() && __m.front().ch.name]))); ok(r[0][0] === r[1][0] && r[0][1] === 10 && r[1][1] === 0, 'a room by link: both race on the same chords ' + JSON.stringify(r));
    await playN(A.p, 4, () => __m.RACE.me.length); await playN(B.p, 2, () => __m.RACE.me.length); await B.p.waitForFunction(() => __m.RACE.on === 4); ok(true, 'each sees the other\'s count');
    await Promise.all([finish(A.p), finish(B.p)]); await Promise.all([shown(A.p), shown(B.p)]); r = await Promise.all([A.p, B.p].map(p => p.textContent('#oS'))); ok(/got 2, you got 4/.test(r[0]) && /got 4, you got 2/.test(r[1]), 'both see the same result: ' + r.join(' / '));
    await A.p.locator('.raceSay button').first().click(); await B.p.waitForFunction(() => /Good game/.test(document.getElementById('raceSaid').textContent)); ok(true, 'a ready phrase arrives');
    await A.p.click('#raceAgain'); await B.p.click('#raceAgain'); await Promise.all([inRace(A.p), inRace(B.p)]); ok(await A.p.evaluate(() => __m.RACE.me.length === 0), 'the rematch starts on both');
    await B.p.evaluate(() => __m.toMenu()); await A.p.waitForFunction(() => __m.RACE.gone); await finish(A.p); await shown(A.p); ok(/They left/.test(await A.p.textContent('#oS')), 'a player who leaves is told of, the race goes on');
    for (const x of [A, B]) await x.p.evaluate(() => { __m.toMenu(); __m.openScr('online'); }); await A.p.click('.raceFindBtn'); await B.p.click('.raceFindBtn'); await Promise.all([A.p, B.p].map(p => p.waitForFunction(() => __m.RACE, null, { timeout: 12000 })));
    r = await Promise.all([A.p, B.p].map(p => p.evaluate(() => __m.RACE.kind))); ok(r.join() === 'live,live', '"Find a player" puts two waiting players together ' + r); await A.ctx.close(); await B.ctx.close();
  },
};
(async () => {
  b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const k of Object.keys(parts)) if (!only || only === k) { console.log('-- ' + k); await parts[k](); }
  await b.close(); ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(fails.length ? fails.length + ' FAILED' : 'meta ok'); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
