// check-paddle-confirm (B-1097): the paddle-confirm logic: which Paddle transactions unlock Premium, and that someone else's transaction is refused. No network.
import { decide, apiBase, TXN_ID } from '../../db/functions/paddle-confirm/logic.mjs';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const U = '3f2b6c1e-8a4d-4c2e-9b1a-0d5e7f9a1b2c', OTHER = '9a8b7c6d-1111-4222-8333-444455556666';
const one = { id: 'txn_01hv8wptq8987qeqzq7xyl3bnb', status: 'completed', customer_id: 'ctm_1', custom_data: { user_id: U }, items: [{ price: { billing_cycle: null } }] };
const mon = { ...one, status: 'paid', subscription_id: 'sub_1', billing_period: { ends_at: '2027-01-14T00:00:00Z' }, items: [{ price: { billing_cycle: { interval: 'month', frequency: 1 } } }] };

let a = decide(one, U);
ok(a.op === 'upsert' && a.row.plan === 'lifetime' && a.row.id === one.id && a.row.user_id === U && a.row.status === 'active' && a.row.expires_at === null && a.row.paddle_txn === one.id, 'a completed one-time payment gives the lifetime row (same shape as the webhook)');
ok(decide({ ...one, status: 'paid' }, U).op === 'upsert', 'paid counts too');
a = decide(mon, U);
ok(a.op === 'upsert' && a.row.plan === 'monthly' && a.row.id === 'sub_1' && a.row.expires_at === '2027-01-14T00:00:00Z' && a.row.status === 'active', 'a paid subscription gives the monthly row keyed by the subscription id');
ok(decide({ ...mon, subscription_id: null }, U).op === 'pending', 'a subscription payment without a subscription id yet waits (the webhook and the game poll will catch it)');
ok(decide({ ...mon, billing_period: null }, U).op === 'pending', 'no billing period yet waits');
ok(decide(one, OTHER).op === 'refuse', "someone else's transaction is refused");
ok(decide({ ...one, custom_data: {} }, U).op === 'refuse' && decide({ ...one, custom_data: null }, U).op === 'refuse' && decide({ ...one, custom_data: { user_id: 5 } }, U).op === 'refuse', 'a transaction with no user id is refused');
ok(decide({ ...one, custom_data: { user_id: U.toUpperCase() } }, U).op === 'upsert', 'the user id compares without case');
for (const s of ['canceled', 'past_due']) ok(decide({ ...one, status: s }, U).op === 'refuse', s + ' does not unlock');
for (const s of ['draft', 'ready', 'billed']) ok(decide({ ...one, status: s }, U).op === 'pending', s + ' waits');
ok(decide({ ...one, subscription_id: 'sub_9' }, U).op === 'refuse', 'a one-time item that carries a subscription id is refused');
ok(decide(null, U).op === 'refuse' && decide({}, U).op === 'refuse' && decide(one, '').op === 'refuse' && decide(one, 'x').op === 'refuse', 'missing transaction or user is refused');
ok(TXN_ID.test(one.id) && !TXN_ID.test('txn_1') && !TXN_ID.test('../x') && !TXN_ID.test(one.id + '/x') && !TXN_ID.test('sub_01hv8wptq8987qeqzq7xyl3bnb'), 'only real transaction ids can be put in the API address');
ok(apiBase('pdl_sdbx_apikey_abc') === 'https://sandbox-api.paddle.com' && apiBase('pdl_live_apikey_abc') === 'https://api.paddle.com' && apiBase('') === null && apiBase('abc') === null && apiBase(undefined) === null, 'the API key prefix picks sandbox or live, anything else is refused');
ok(decide({ ...one, billed_at: '2026-12-20T10:00:00Z' }, U).row.purchased_at === '2026-12-20T10:00:00Z' && !('purchased_at' in decide(one, U).row), 'B-1100: the confirm row carries Paddle\'s purchase time when there is one');
console.log(bad ? bad + ' paddle-confirm check(s) failed' : 'paddle confirm: ownership, status and plan rules OK');
process.exit(bad ? 1 : 0);
