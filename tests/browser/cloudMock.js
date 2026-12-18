// A fake Supabase for the tests (the container and CI have no network to it): install(ctx, opts) points the page at https://tavi-test.supabase.co,
// answers every endpoint the game uses (auth, PostgREST tables, rpc) and records what the game sent.
//   opts: user {id,email,name} · admin bool · session bool (start already signed in) · remote (the progress row the server holds: {v,prog,stats} or null)
//         premium (what my_premium returns, default {premium:false}) · stats (what admin_stats returns) · down (true: every request fails, like being offline)
//         players (what player_count returns, default 0) · feedbackFail (true: inserting feedback fails) · feedback (rows an admin gets back, default: what was sent)
//         confirm ({status, body, premium}: what the paddle-confirm function answers; with ok in the body, my_premium then returns `premium`; default: 404, not deployed)
// Returns the state: {reqs:[{method,path,body,auth}], events:[], feedback:[sent rows], confirms:[{body,auth}], progress (last pushed data), cfg, setOpts}
const CFG = { url: 'https://tavi-test.supabase.co', key: 'sb_publishable_test' };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,apikey,content-type,prefer,x-client-info', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS' };
async function install(ctx, o = {}) {
  const S = { reqs: [], events: [], feedback: [], confirms: [], progress: null, cfg: CFG, o, deleted: false };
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
    if (u.pathname === '/rest/v1/rpc/delete_my_data') { S.deleted = true; S.o.remote = null; return route.fulfill({ status: 204, headers: CORS }); }
    return json(route, { message: 'unmocked ' + p }, 404);
  });
  await ctx.addInitScript(([cfg, sess, u]) => {
    window.__TAVI_CLOUD = cfg;
    if (sess && !localStorage.getItem('tavi-auth')) localStorage.setItem('tavi-auth', JSON.stringify({ at: 'AT1', rt: 'RT1', exp: Math.floor(Date.now() / 1000) + 3600, user: null }));
  }, [CFG, !!o.session, user]);
  return S;
}
module.exports = { install, CFG };
