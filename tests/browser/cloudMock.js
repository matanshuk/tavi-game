// A fake Supabase for the tests (the container and CI have no network to it): install(ctx, opts) points the page at https://tavi-test.supabase.co,
// answers every endpoint the game uses (auth, PostgREST tables, rpc) and records what the game sent.
//   opts: user {id,email,name} · admin bool · session bool (start already signed in) · remote (the progress row the server holds: {v,prog,stats} or null)
//         premium (what my_premium returns, default {premium:false}) · stats (what admin_stats returns) · down (true: every request fails, like being offline)
//         players (what player_count returns, default 0) · feedbackFail (true: inserting feedback fails) · feedback (rows an admin gets back, default: what was sent)
//         confirm ({status, body, premium}: what the paddle-confirm function answers; with ok in the body, my_premium then returns `premium`; default: 404, not deployed)
//         meta (the player_meta row for the new layer) · box (what a reward box holds: {freeze, item, dup}) · hub (a Map shared by two contexts: live rooms between them)
// Returns the state: {reqs:[{method,path,body,auth}], events:[], feedback:[sent rows], confirms:[{body,auth}], progress (last pushed data), cfg, setOpts}
const CFG = { url: 'https://tavi-test.supabase.co', key: 'sb_publishable_test' };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,apikey,content-type,prefer,x-client-info', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS' };
// the meta_* and league_* functions (db/schema.sql has the real ones, checked by check-sql.js); prices like SHOP
const PRICE = { kit_frost: 150, kit_ever: 150, kit_dusk: 300, kit_gold: 600, e_ice: 300, e_rose: 600 };
function metaFake(S, fn, b) {
  const m = S.meta, day = Math.floor(Date.now() / 864e5), out = x => ({ ...m, day, ...x });
  if (fn === 'meta_level') { const k = Math.max(0, b.p_level - m.paid_lv); m.paid_lv += k; m.coins += 50 * k; return out({ got: 50 * k }); }
  if (fn === 'meta_box') { if (m.boxes.includes(b.p_kind)) return { error: 'already opened' }; m.boxes.push(b.p_kind); m.coins += 30; const x = S.o.box || {}; if (x.freeze) m.freezes++; if (x.item) m.items.push(x.item); return out({ got: 30, freeze: false, item: null, dup: false, ...x }); }
  if (fn === 'meta_buy') { const p = PRICE[b.p_item], pr = Object.keys(PRICE)[day % 6] === b.p_item ? Math.round(p * .8) : p; if (m.coins < pr) return { error: 'not enough coins' }; m.coins -= pr; m.items.push(b.p_item); return out(); }
  if (fn === 'meta_wear') { m[b.p_kind] = b.p_item; return out(); }
  if (fn === 'meta_freeze') { if (!m.freezes) return out({ ok: false }); m.freezes--; return out({ ok: true }); }
  if (fn === 'meta_nick') { m.na = b.p_a; m.nb = b.p_b; return out(); }
  if (fn === 'meta_test_pack') { const c = { p1: 100, p2: 550, p3: 1200 }[b.p_pack]; m.coins += c; return out({ got: c }); }
  if (fn === 'meta_join') { m.invited = true; return out({ join: 'ok', fa: 3, fb: 4 }); }
  if (fn === 'meta_invite_check') return out({ got: 0 });
  if (fn === 'league_leave') { S.lgOut = b.p_out; return { out: b.p_out }; }
  if (fn === 'league_sync') { if (S.lgOut) return { out: true }; const rows = [{ na: m.na, nb: m.nb, skin: m.skin, xp: b.p_xp, me: true }, { na: 5, nb: 6, skin: 'kit_dusk', xp: 40, me: false }].sort((x, y) => y.xp - x.xp); return { league: 1, ends: Math.floor(Date.now() / 1000) + 200000, last: { week: '2026-12-14', rank: 2, xp: 90, league: 0, up: true }, rows, friends: [...rows, { na: 9, nb: 2, skin: 'kit_gold', xp: 12, me: false }].sort((x, y) => y.xp - x.xp) }; }
  return out();
}
// a stand-in for Supabase Realtime: the pages whose contexts got the same `hub` (a Map) hear each other on the same topic
function realtime(ctx, hub) {
  return ctx.routeWebSocket(/tavi-test\.supabase\.co\/realtime/, ws => {
    let tp = '';
    const drop = () => { const s = hub.get(tp); if (s) s.delete(ws); };
    ws.onMessage(t => {
      const m = JSON.parse(t);
      if (m.event === 'phx_join') { tp = m.topic; if (!hub.has(tp)) hub.set(tp, new Set()); hub.get(tp).add(ws); ws.send(JSON.stringify({ topic: tp, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } })); }
      else if (m.event === 'broadcast') { for (const o of hub.get(m.topic) || []) if (o !== ws) o.send(JSON.stringify({ topic: m.topic, event: 'broadcast', ref: null, payload: m.payload })); }
      else if (m.event === 'phx_leave') drop();
    });
    ws.onClose(drop);
  });
}
async function install(ctx, o = {}) {
  const S = { reqs: [], events: [], feedback: [], confirms: [], progress: null, cfg: CFG, o, deleted: false, metaCalls: [],
    meta: { coins: 0, freezes: 0, paid_lv: 1, skin: '', fx: '', na: 1, nb: 2, code: 'ABCD1234', invited: false, inv_done: false, friends: 0, items: [], boxes: [], ...(o.meta || {}) } };
  const user = o.user || { id: '00000000-0000-4000-8000-000000000001', email: 'player@example.com', name: 'Pat Player' };
  const json = (route, body, status = 200) => route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  await ctx.route(CFG.url + '/**', async route => {
    const rq = route.request(), u = new URL(rq.url()), m = rq.method(), p = u.pathname + u.search;
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (S.o.down) return route.abort('internetdisconnected');
    let body = null; try { body = rq.postDataJSON(); } catch (e) {}
    S.reqs.push({ method: m, path: p, body, auth: rq.headers()['authorization'] || '', apikey: rq.headers()['apikey'] || '' });
    if (u.pathname === '/auth/v1/authorize') return route.fulfill({ status: 200, headers: { 'content-type': 'text/html' }, body: '<p>google sign-in</p>' });
    if (u.pathname === '/auth/v1/token') return json(route, { access_token: 'AT2', refresh_token: 'RT2', expires_in: 3600 });
    if (u.pathname === '/auth/v1/user') return json(route, { id: user.id, email: user.email, user_metadata: { full_name: user.name } });
    if (u.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers: CORS });
    if (u.pathname === '/rest/v1/progress' && m === 'GET') return json(route, S.o.remote ? [{ data: S.o.remote }] : []);
    if (u.pathname === '/rest/v1/progress' && m === 'POST') { S.progress = body.data; S.o.remote = body.data; return route.fulfill({ status: 201, headers: CORS }); }
    if (u.pathname === '/rest/v1/events' && m === 'POST') { S.events.push(...(Array.isArray(body) ? body : [body])); return route.fulfill({ status: 201, headers: CORS }); }
    if (u.pathname === '/rest/v1/feedback' && m === 'POST') { if (S.o.feedbackFail) return json(route, { message: 'fail' }, 500); S.feedback.push(body); return route.fulfill({ status: 201, headers: CORS }); }
    if (u.pathname === '/rest/v1/feedback' && m === 'GET') return json(route, S.o.admin ? (S.o.feedback || S.feedback.map(f => ({ at: '2026-12-17T10:00:00Z', txt: f.txt, chapter: f.chapter, screen: f.screen, ver: f.ver })).reverse()) : []);// RLS: only an admin gets rows
    if (u.pathname === '/rest/v1/rpc/player_count') return json(route, S.o.players || 0);
    if (u.pathname === '/functions/v1/paddle-confirm' && m === 'POST') { S.confirms.push({ body, auth: rq.headers()['authorization'] || '' }); const c = S.o.confirm || { status: 404, body: { ok: false } }; if (c.body && c.body.ok && c.premium) S.o.premium = c.premium; return json(route, c.body || {}, c.status || 200); }
    if (u.pathname === '/rest/v1/rpc/is_admin') return json(route, !!S.o.admin);
    if (u.pathname === '/rest/v1/rpc/admin_stats') return S.o.admin ? json(route, S.o.stats || {}) : json(route, { message: 'not allowed' }, 403);
    if (u.pathname === '/rest/v1/rpc/my_premium') return json(route, S.o.premium || { premium: false });
    if (/^\/rest\/v1\/rpc\/(meta|league)_/.test(u.pathname)) { const fn = u.pathname.split('/').pop(); S.metaCalls.push([fn, body]); if (!S.o.admin) return json(route, { message: 'not open yet' }, 403); const r = metaFake(S, fn, body || {}); return r.error ? json(route, { message: r.error }, 400) : json(route, r); }
    if (u.pathname === '/rest/v1/rpc/delete_my_data') { S.deleted = true; S.o.remote = null; return route.fulfill({ status: 204, headers: CORS }); }
    return json(route, { message: 'unmocked ' + p }, 404);
  });
  await realtime(ctx, o.hub || new Map());
  await ctx.addInitScript(([cfg, sess, u]) => {
    window.__TAVI_CLOUD = cfg;
    if (sess && !localStorage.getItem('tavi-auth')) localStorage.setItem('tavi-auth', JSON.stringify({ at: 'AT1', rt: 'RT1', exp: Math.floor(Date.now() / 1000) + 3600, user: null }));
  }, [CFG, !!o.session, user]);
  return S;
}
module.exports = { install, CFG };
