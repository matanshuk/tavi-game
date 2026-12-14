// Supabase Edge Function "paddle-webhook" (B-1092). Deploy with JWT verification OFF (Paddle sends no Supabase token).
// Secrets (Supabase > Edge Functions > Secrets, never in the repo): PADDLE_WEBHOOK_SECRET (the notification destination's secret key).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { verify, route } from './logic.mjs';

const env = k => Deno.env.get(k) || '';
async function db(method, path, body) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  const r = await fetch(env('SUPABASE_URL') + '/rest/v1/' + path, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
  });
  if (!r.ok) throw new Error(method + ' ' + path + ' ' + r.status + ' ' + (await r.text()));
}

Deno.serve(async req => {
  if (req.method !== 'POST') return new Response('no', { status: 405 });
  const raw = await req.text();
  if (!(await verify(req.headers.get('paddle-signature'), raw, env('PADDLE_WEBHOOK_SECRET')))) return new Response('bad signature', { status: 401 });
  let ev; try { ev = JSON.parse(raw); } catch (e) { return new Response('bad json', { status: 400 }); }
  const a = route(ev);
  try {
    if (a.op === 'upsert') await db('POST', 'entitlements?on_conflict=id', { ...a.row, updated_at: new Date().toISOString() });
    else if (a.op === 'revoke') {
      const now = new Date().toISOString();
      if (a.txn) await db('PATCH', 'entitlements?paddle_txn=eq.' + encodeURIComponent(a.txn), { status: 'revoked', updated_at: now });
      if (a.txn) await db('PATCH', 'entitlements?id=eq.' + encodeURIComponent(a.txn), { status: 'revoked', updated_at: now });
      if (a.sub) await db('PATCH', 'entitlements?id=eq.' + encodeURIComponent(a.sub), { status: 'revoked', updated_at: now });
    }
  } catch (e) { console.error(String(e)); return new Response('db error', { status: 500 }); } // 500 makes Paddle retry
  return new Response(JSON.stringify({ ok: true, op: a.op, why: a.why }), { headers: { 'Content-Type': 'application/json' } });
});
