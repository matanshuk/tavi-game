// paddle-webhook logic (B-1092): pure, so tests/checks/check-paddle.mjs can run it in Node. index.js wires it to Deno and Supabase.
// Paddle signs each webhook: header Paddle-Signature "ts=<unix seconds>;h1=<hex HMAC-SHA256 of `${ts}:${rawBody}` with the endpoint secret>".
export const MAX_AGE_S = 300; // Paddle's own examples use 5 s; a few minutes tolerates clock drift and retries

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
export async function hmacHex(secret, text) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}
function sameText(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

// true when the signature matches and is fresh. Several h1 values may be present while a secret is being rotated.
export async function verify(header, raw, secret, nowS = Math.floor(Date.now() / 1000)) {
  if (!header || !secret) return false;
  const parts = Object.create(null), h1 = [];
  for (const p of header.split(';')) { const i = p.indexOf('='); if (i < 1) continue; const k = p.slice(0, i).trim(), v = p.slice(i + 1).trim(); if (k === 'h1') h1.push(v); else parts[k] = v; }
  const ts = parseInt(parts.ts, 10);
  if (!ts || !h1.length || Math.abs(nowS - ts) > MAX_AGE_S) return false;
  const want = await hmacHex(secret, `${ts}:${raw}`);
  return h1.some(s => sameText(s, want));
}

// B-1154: Paddle retries failed deliveries for days, so an old event can arrive after a newer one. This PostgREST filter lets a write through only when the row
// has not seen a newer event (event_at = Paddle's occurred_at of the last applied one).
export const notNewer = at => 'or=' + encodeURIComponent(`(event_at.is.null,event_at.lte."${at}")`);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const userOf = d => { const u = d && d.custom_data && d.custom_data.user_id; return typeof u === 'string' && UUID.test(u) ? u : null; };

// Turns one Paddle event into a database action:
//   {op:'upsert', row} · {op:'revoke', txn} · {op:'ignore', why}
export function route(ev) {
  const t = ev && ev.event_type, d = ev && ev.data;
  if (!t || !d) return { op: 'ignore', why: 'not an event' };
  if (t === 'transaction.completed') {
    if (d.subscription_id) return { op: 'ignore', why: 'subscription payment (handled by subscription events)' };
    const user = userOf(d); if (!user) return { op: 'ignore', why: 'no user id' };
    return { op: 'upsert', row: { id: d.id, user_id: user, product: 'premium', plan: 'lifetime', status: 'active', expires_at: null, paddle_customer: d.customer_id || null, paddle_txn: d.id, ...((d.billed_at || d.created_at) ? { purchased_at: d.billed_at || d.created_at } : {}) } };
  }
  if (/^subscription\.(created|updated|activated|canceled|past_due|paused|resumed|trialing)$/.test(t)) {
    const user = userOf(d); if (!user) return { op: 'ignore', why: 'no user id' };
    const period = d.current_billing_period && d.current_billing_period.ends_at;
    const status = d.status || 'active';
    // B-1159: a subscription may start with a free week; until Paddle bills it for the first time nothing was paid (first_billed_at is null during a trial)
    const started = d.started_at || d.first_billed_at || d.created_at, unpaid = status === 'trialing' || d.first_billed_at === null;
    // a canceled subscription stays Premium to the end of what was paid (nothing paid: until the cancel); Paddle sends canceled_at / the period end
    const expires = status === 'canceled' ? ((unpaid ? null : period) || d.canceled_at || null) : (period || null);
    return { op: 'upsert', row: { id: d.id, user_id: user, product: 'premium', plan: 'monthly', status, expires_at: expires, unpaid, cancel_at: (d.scheduled_change && d.scheduled_change.action === 'cancel' && d.scheduled_change.effective_at) || null, paddle_customer: d.customer_id || null, paddle_txn: d.transaction_id || null, ...(started ? { purchased_at: started } : {}) } };
  }
  if (t === 'adjustment.created' || t === 'adjustment.updated') {
    if (d.action === 'refund' || d.action === 'chargeback') {
      if (d.status && d.status !== 'approved') return { op: 'ignore', why: 'refund not approved yet' };
      return { op: 'revoke', txn: d.transaction_id, sub: d.subscription_id || null };
    }
    return { op: 'ignore', why: 'adjustment ' + d.action };
  }
  return { op: 'ignore', why: 'event ' + t };
}
