// check-paddle (B-1092): the paddle-webhook logic: signatures and how each Paddle event changes Premium. No network.
import { verify, route, hmacHex, notNewer } from '../../db/functions/paddle-webhook/logic.mjs';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const S = 'pdl_ntfset_test_secret', U = '3f2b6c1e-8a4d-4c2e-9b1a-0d5e7f9a1b2c', now = 1797300000;
const sign = async (raw, ts = now, sec = S) => `ts=${ts};h1=${await hmacHex(sec, ts + ':' + raw)}`;
const raw = JSON.stringify({ event_type: 'transaction.completed', data: { id: 'txn_1', customer_id: 'ctm_1', custom_data: { user_id: U } } });
ok(await verify(await sign(raw), raw, S, now), 'good signature accepted');
ok(!(await verify(await sign(raw), raw + ' ', S, now)), 'changed body refused');
ok(!(await verify(await sign(raw, now, 'other'), raw, S, now)), 'wrong secret refused');
ok(!(await verify(await sign(raw, now - 3600), raw, S, now)), 'old signature refused');
ok(!(await verify('', raw, S, now)) && !(await verify('garbage', raw, S, now)), 'missing / malformed header refused');
ok(await verify(`ts=${now};h1=deadbeef;h1=${await hmacHex(S, now + ':' + raw)}`, raw, S, now), 'second h1 (secret rotation) accepted');

let a = route(JSON.parse(raw));
ok(a.op === 'upsert' && a.row.plan === 'lifetime' && a.row.user_id === U && a.row.status === 'active' && a.row.expires_at === null, 'lifetime purchase');
a = route({ event_type: 'transaction.completed', data: { id: 'txn_2', subscription_id: 'sub_1', custom_data: { user_id: U } } });
ok(a.op === 'ignore', 'subscription payment left to subscription events');
a = route({ event_type: 'transaction.completed', data: { id: 'txn_3', custom_data: { user_id: 'not-a-uuid' } } });
ok(a.op === 'ignore', 'bad user id ignored');
const sub = st => ({ event_type: 'subscription.' + st, data: { id: 'sub_1', status: st === 'created' ? 'active' : st, customer_id: 'ctm_1', transaction_id: 'txn_2', current_billing_period: { ends_at: '2027-01-14T00:00:00Z' }, custom_data: { user_id: U } } });
a = route(sub('created'));
ok(a.op === 'upsert' && a.row.plan === 'monthly' && a.row.status === 'active' && a.row.expires_at === '2027-01-14T00:00:00Z' && a.row.id === 'sub_1', 'monthly start');
a = route(sub('canceled'));
ok(a.op === 'upsert' && a.row.status === 'canceled' && a.row.expires_at === '2027-01-14T00:00:00Z', 'cancel keeps the paid period');
a = route(sub('past_due'));
ok(a.op === 'upsert' && a.row.status === 'past_due', 'past due recorded');
a = route({ event_type: 'adjustment.created', data: { action: 'refund', status: 'pending_approval', transaction_id: 'txn_1' } });
ok(a.op === 'ignore', 'pending refund ignored');
a = route({ event_type: 'adjustment.updated', data: { action: 'refund', status: 'approved', transaction_id: 'txn_1' } });
ok(a.op === 'revoke' && a.txn === 'txn_1', 'approved refund revokes');
a = route({ event_type: 'adjustment.created', data: { action: 'chargeback', transaction_id: 'txn_1', subscription_id: 'sub_1' } });
ok(a.op === 'revoke' && a.sub === 'sub_1', 'chargeback revokes');
// B-1100: the purchase time travels with the row (Paddle's own time) so the server can tell a launch-bonus Founder from a later buyer
a = route({ event_type: 'transaction.completed', data: { id: 'txn_9', billed_at: '2026-12-20T10:00:00Z', created_at: '2026-12-20T09:59:00Z', custom_data: { user_id: U } } });
ok(a.row.purchased_at === '2026-12-20T10:00:00Z', 'lifetime row carries the purchase time');
a = route({ event_type: 'subscription.created', data: { id: 'sub_9', status: 'active', started_at: '2026-12-21T08:00:00Z', created_at: '2026-12-21T08:00:05Z', custom_data: { user_id: U } } });
ok(a.row.purchased_at === '2026-12-21T08:00:00Z', 'monthly row carries the start time');
a = route(sub('updated'));
ok(!('purchased_at' in a.row), 'an event without a time does not overwrite the stored purchase time with null');
// B-1159: the free week: nothing paid until the first bill; the start of the week is the purchase time
const week = { id: 'sub_7', status: 'trialing', started_at: '2026-12-29T08:00:00Z', first_billed_at: null, created_at: '2026-12-29T08:00:01Z', current_billing_period: { ends_at: '2027-01-05T08:00:00Z' }, custom_data: { user_id: U } };
a = route({ event_type: 'subscription.trialing', data: week });
ok(a.row.status === 'trialing' && a.row.unpaid === true && a.row.expires_at === '2027-01-05T08:00:00Z' && a.row.purchased_at === '2026-12-29T08:00:00Z', 'free week: trialing, unpaid, ends with the week');
a = route({ event_type: 'subscription.activated', data: { ...week, status: 'active', first_billed_at: '2027-01-05T08:00:00Z' } });
ok(a.row.status === 'active' && a.row.unpaid === false && a.row.purchased_at === '2026-12-29T08:00:00Z', 'free week paid: active, and the start stays the purchase time');
a = route({ event_type: 'subscription.canceled', data: { ...week, status: 'canceled', canceled_at: '2026-12-30T08:00:00Z' } });
ok(a.row.status === 'canceled' && a.row.unpaid === true && a.row.expires_at === '2026-12-30T08:00:00Z', 'free week canceled at once: ends at the cancel, still unpaid');
ok(route(sub('created')).row.unpaid === false, 'a normal subscription is not unpaid');
// B-1154: a cancel booked for the end of the period; an immediate cancel ends now; late events are filtered by time
a = route({ event_type: 'subscription.updated', data: { ...sub('updated').data, status: 'active', scheduled_change: { action: 'cancel', effective_at: '2027-01-14T00:00:00Z' } } });
ok(a.row.status === 'active' && a.row.cancel_at === '2027-01-14T00:00:00Z' && route(sub('created')).row.cancel_at === null, 'cancel at period end: still active, marked as ending');
a = route({ event_type: 'subscription.canceled', data: { ...sub('canceled').data, current_billing_period: null, canceled_at: '2026-12-24T17:00:00Z' } });
ok(a.row.expires_at === '2026-12-24T17:00:00Z', 'immediate cancel: access ends at the cancel time');
ok(decodeURIComponent(notNewer('2026-12-24T17:00:00Z')) === 'or=(event_at.is.null,event_at.lte."2026-12-24T17:00:00Z")', 'late event filter');
ok(route({ event_type: 'customer.created', data: {} }).op === 'ignore', 'other events ignored');
console.log(bad ? bad + ' paddle check(s) failed' : 'paddle webhook: signatures and events OK');
process.exit(bad ? 1 : 0);
