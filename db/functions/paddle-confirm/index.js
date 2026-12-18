// Supabase Edge Function "paddle-confirm" (B-1097): unlock Premium right after paying, without waiting for the webhook.
// Deploy with JWT verification ON (the default): the game calls it with the signed-in player's token, and the function also checks the token itself (auth/v1/user).
// Secrets (Supabase > Edge Functions > Secrets, never in the repo): PADDLE_API_KEY (Paddle > Developer tools > Authentication > API keys, permission: transaction read;
// a pdl_sdbx_ key for the sandbox, a pdl_live_ key for the real shop). SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Request: POST {"txn":"txn_..."}. Answer: {ok:true} when the entitlement exists, {ok:false,pending:true} when Paddle has not finished yet (the game keeps asking), 4xx otherwise.
import { TXN_ID, apiBase, decide } from './logic.mjs';

const env = k => Deno.env.get(k) || '';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return out({ ok: false, why: 'POST only' }, 405);
  const auth = req.headers.get('authorization') || '';
  if (!/^Bearer .+/.test(auth)) return out({ ok: false, why: 'sign in first' }, 401);
  // who is this? ask Supabase Auth with the player's own token
  const who = await fetch(env('SUPABASE_URL') + '/auth/v1/user', { headers: { apikey: env('SUPABASE_ANON_KEY'), Authorization: auth } }).catch(() => null);
  if (!who || !who.ok) return out({ ok: false, why: 'sign in first' }, 401);
  const user = await who.json().catch(() => null);
  if (!user || !user.id) return out({ ok: false, why: 'sign in first' }, 401);
  let body; try { body = await req.json(); } catch (e) { return out({ ok: false, why: 'bad json' }, 400); }
  const txnId = body && body.txn;
  if (typeof txnId !== 'string' || !TXN_ID.test(txnId)) return out({ ok: false, why: 'bad transaction id' }, 400);
  const base = apiBase(env('PADDLE_API_KEY'));
  if (!base) return out({ ok: false, why: 'not configured' }, 500);
  const pr = await fetch(base + '/transactions/' + txnId, { headers: { Authorization: 'Bearer ' + env('PADDLE_API_KEY') } }).catch(() => null);
  if (!pr) return out({ ok: false, pending: true, why: 'Paddle unreachable' }, 502);
  if (pr.status === 404) return out({ ok: false, why: 'unknown transaction' }, 404);
  if (!pr.ok) { console.error('paddle ' + pr.status); return out({ ok: false, pending: true, why: 'Paddle error' }, 502); }
  const j = await pr.json().catch(() => null);
  const a = decide(j && j.data, user.id);
  if (a.op === 'refuse') return out({ ok: false, why: a.why }, 403);
  if (a.op === 'pending') return out({ ok: false, pending: true, why: a.why }, 202);
  // insert only: if the webhook already wrote the row (or later changed it: canceled, refunded) it stays as it is
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  const r = await fetch(env('SUPABASE_URL') + '/rest/v1/entitlements?on_conflict=id', {
    method: 'POST', body: JSON.stringify({ ...a.row, updated_at: new Date().toISOString() }),
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' } });
  if (!r.ok) { console.error('db ' + r.status + ' ' + (await r.text())); return out({ ok: false, why: 'db error' }, 500); }
  return out({ ok: true, plan: a.row.plan });
});
