// paddle-confirm logic (B-1097): pure, so tests/checks/check-paddle-confirm.mjs can run it in Node. index.js wires it to Deno, Supabase and the Paddle API.
// The game sends the transaction id right after Paddle's checkout says "completed". The function reads that transaction from Paddle (with the API key,
// which lives only in the Supabase secret PADDLE_API_KEY), checks it is paid and belongs to the signed-in user, and writes the same entitlement row the
// paddle-webhook would write. The webhook stays the source of truth for renewals, cancels and refunds (this function only ever inserts a missing row).

export const TXN_ID = /^txn_[a-z0-9]{20,40}$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Paddle keys say which side they belong to: pdl_sdbx_... is the sandbox, pdl_live_... the real one. null for anything else (the function then refuses to call out).
export function apiBase(key) {
  if (typeof key !== 'string') return null;
  if (/^pdl_sdbx_/.test(key)) return 'https://sandbox-api.paddle.com';
  if (/^pdl_live_/.test(key)) return 'https://api.paddle.com';
  return null;
}

// txn = the `data` of Paddle's GET /transactions/{id}; userId = the id from the verified sign-in token.
// Returns {op:'upsert', row} · {op:'pending', why} (try again or wait for the webhook) · {op:'refuse', why}
export function decide(txn, userId) {
  if (!txn || typeof txn !== 'object' || typeof txn.id !== 'string') return { op: 'refuse', why: 'no transaction' };
  if (typeof userId !== 'string' || !UUID.test(userId)) return { op: 'refuse', why: 'no user' };
  const owner = txn.custom_data && txn.custom_data.user_id;
  if (typeof owner !== 'string' || owner.toLowerCase() !== userId.toLowerCase()) return { op: 'refuse', why: 'transaction belongs to someone else' };
  if (txn.status === 'paid' || txn.status === 'completed') { /* paid */ }
  else if (txn.status === 'billed' || txn.status === 'ready' || txn.status === 'draft') return { op: 'pending', why: 'not paid yet (' + txn.status + ')' };
  else return { op: 'refuse', why: 'not paid (' + txn.status + ')' };
  const recurring = Array.isArray(txn.items) && txn.items.some(i => i && i.price && i.price.billing_cycle);
  if (!recurring) { // a one-time price: the lifetime plan; same row as paddle-webhook's transaction.completed
    if (txn.subscription_id) return { op: 'refuse', why: 'subscription payment' };
    return { op: 'upsert', row: { id: txn.id, user_id: userId.toLowerCase(), product: 'premium', plan: 'lifetime', status: 'active', expires_at: null, paddle_customer: txn.customer_id || null, paddle_txn: txn.id, ...((txn.billed_at || txn.created_at) ? { purchased_at: txn.billed_at || txn.created_at } : {}) } };
  }
  // monthly: the row is keyed by the subscription id (like the subscription events); it may not exist for a few seconds after the payment
  if (!txn.subscription_id) return { op: 'pending', why: 'subscription not created yet' };
  // B-1159: the free week is a completed transaction of 0 for a price with a trial; its billing period is the week itself
  const totals = txn.details && txn.details.totals, trial = !!totals && String(totals.total) === '0' && txn.items.some(i => i && i.price && i.price.trial_period);
  const ends = txn.billing_period && txn.billing_period.ends_at;
  if (!ends) return { op: 'pending', why: 'no billing period yet' };
  return { op: 'upsert', row: { id: txn.subscription_id, user_id: userId.toLowerCase(), product: 'premium', plan: 'monthly', status: trial ? 'trialing' : 'active', expires_at: ends, unpaid: trial, paddle_customer: txn.customer_id || null, paddle_txn: txn.id, ...((txn.billed_at || txn.created_at) ? { purchased_at: txn.billed_at || txn.created_at } : {}) } };
}
