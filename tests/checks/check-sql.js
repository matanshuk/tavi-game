// check-sql (B-1110, B-1111, B-1095, B-1104): runs db/schema.sql on a throwaway local PostgreSQL (stubbed Supabase auth and roles), seeds events,
// entitlements and feedback, and checks the admin numbers (return rates, first-run funnel, where devices were last seen, Premium counts), the feedback
// row-level security and the public player count. Needs the PostgreSQL server programs (initdb, pg_ctl, psql); without them it says "skipped" and passes.
// Nothing here touches the live Supabase project.
const { spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };

const bin = (() => {
  const dirs = ['', ...(fs.existsSync('/usr/lib/postgresql') ? fs.readdirSync('/usr/lib/postgresql').sort().reverse().map(v => `/usr/lib/postgresql/${v}/bin/`) : [])];
  for (const d of dirs) { const r = spawnSync(d + 'initdb', ['--version']); if (!r.error && r.status === 0) return d; }
  return null;
})();
if (!bin) { console.log('sql check: skipped (no PostgreSQL server programs found)'); process.exit(0); }

const root = process.getuid && process.getuid() === 0;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tavi-pg-'));
if (root) spawnSync('chown', ['postgres', dir]);
const run = (cmd, args, o = {}) => root ? spawnSync('runuser', ['-u', 'postgres', '--', cmd, ...args], { encoding: 'utf8', ...o }) : spawnSync(cmd, args, { encoding: 'utf8', ...o });
const data = path.join(dir, 'data'), PORT = '54329';
const stop = () => { run(bin + 'pg_ctl', ['-D', data, '-m', 'immediate', 'stop']); fs.rmSync(dir, { recursive: true, force: true }); };
const die = m => { console.log('FAIL', m); stop(); process.exit(1); };
let r = run(bin + 'initdb', ['-D', data, '-A', 'trust', '-U', 'postgres']); if (r.status) die('initdb: ' + r.stderr);
r = run(bin + 'pg_ctl', ['-D', data, '-o', `-c listen_addresses='' -c unix_socket_directories='${dir}' -p ${PORT}`, '-l', path.join(dir, 'log'), '-w', 'start']); if (r.status) die('pg_ctl: ' + r.stderr + r.stdout);
const psql = (sql, role, email) => {
  const pre = role ? `set role ${role}; select set_config('request.jwt.claims', '${JSON.stringify({ email: email || '' })}', false) \\g /dev/null\n` : '';
  const x = run(bin + 'psql', ['-h', dir, '-p', PORT, '-U', 'postgres', '-d', 'postgres', '-X', '-At', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: pre + sql + '\n' });
  return { out: (x.stdout || '').trim(), err: (x.stderr || '').trim(), status: x.status };
};
const must = (sql, role, email) => { const x = psql(sql, role, email); if (x.status) die(x.err); return x.out; };

// ---- a stand-in for the parts of Supabase the schema uses ----
must(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; grant usage on schema public to anon, authenticated, service_role;
 create schema auth; create table auth.users (id uuid primary key, email text);
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
 create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
 grant usage on schema auth to anon, authenticated;`);
const schema = fs.readFileSync(path.resolve(__dirname, '..', '..', 'db', 'schema.sql'), 'utf8');
let x = psql(schema); ok(!x.status, 'schema.sql runs on an empty database: ' + x.err);
x = psql(schema); ok(!x.status, 'schema.sql runs a second time (idempotent): ' + x.err);

// ---- seeded events (T = today, UTC) ----
const ts = (days, h = 12) => `(date_trunc('day', now() at time zone 'UTC') - interval '${days} days' + interval '${h} hours') at time zone 'UTC'`;
const E = [];
const ev = (did, days, kind, data, h) => E.push(`('${did}', ${ts(days, h)}, '${kind}', ${data ? `'${JSON.stringify(data)}'::jsonb` : 'null'})`);
const story = (ch, stage, extra = {}) => ({ mode: 'story', ch, stage, ...extra });
// A first seen 10 days ago, back on day 1 and day 5: finished, cleared stage 1, beat boss 1
ev('A', 10, 'visit'); ev('A', 10, 'run_start', story(1, 0), 13); ev('A', 10, 'stage_clear', story(1, 0), 14); ev('A', 10, 'run_end', story(1, 3, { result: 'win' }), 15); ev('A', 9, 'visit'); ev('A', 5, 'visit');
// B: back on day 6 only; lost a run
ev('B', 10, 'visit'); ev('B', 10, 'run_start', story(1, 0), 13); ev('B', 10, 'run_end', story(1, 0, { result: 'lose' }), 14); ev('B', 4, 'visit');
// C: back on day 9 only
ev('C', 10, 'visit'); ev('C', 1, 'visit');
// D: never came back, only looked at the menu. E: never came back, last seen starting a run
ev('D', 3, 'visit'); ev('E', 3, 'visit'); ev('E', 3, 'run_start', story(1, 1), 13);
// F: first seen yesterday, back today. G: first seen today
ev('F', 1, 'visit'); ev('F', 2, 'install', { via: 'appinstalled' }); ev('F', 1, 'install', { via: 'standalone' }); ev('H', 40, 'install', { via: 'appinstalled' }); ev('F', 0, 'visit', null, 1); ev('G', 0, 'visit', null, 1);
// H: first seen 40 days ago (outside a 30 day window), so not a new device
ev('H', 40, 'visit'); ev('H', 1, 'visit');
must(`insert into events (did, at, kind, data) values ${E.join(',')};`);
must(`insert into auth.users (id, email) values ('00000000-0000-4000-8000-000000000001', 'a@x.com'), ('00000000-0000-4000-8000-000000000002', 'b@x.com'), ('00000000-0000-4000-8000-000000000003', 'c@x.com'), ('00000000-0000-4000-8000-000000000004', 'd@x.com'), ('00000000-0000-4000-8000-000000000005', 'e@x.com');
 insert into entitlements (id, user_id, plan, status, expires_at, created_at, updated_at) values
 ('e1', '00000000-0000-4000-8000-000000000001', 'monthly', 'active', now() + interval '20 days', now() - interval '1 day', now() - interval '1 day'),
 ('e2', '00000000-0000-4000-8000-000000000002', 'monthly', 'active', now() + interval '5 days', now() - interval '60 days', now() - interval '60 days'),
 ('e3', '00000000-0000-4000-8000-000000000003', 'lifetime', 'active', null, now() - interval '2 days', now() - interval '2 days'),
 ('e4', '00000000-0000-4000-8000-000000000004', 'monthly', 'canceled', now() + interval '3 days', now() - interval '20 days', now() - interval '3 days'),
 ('e5', '00000000-0000-4000-8000-000000000005', 'lifetime', 'revoked', null, now() - interval '5 days', now() - interval '1 day');`);

const ADMIN = 'matanshuker2153@gmail.com';
const stats = JSON.parse(must('select public.admin_stats(30);', 'authenticated', ADMIN).split('\n').pop());
if (process.env.SHOW) console.log(JSON.stringify(stats.retention), JSON.stringify(stats.funnel), JSON.stringify(stats.lastseen), JSON.stringify(stats.premium));
const R = stats.retention, F = stats.funnel;
ok(R.new === 7, 'retention: 7 new devices in the window (H is older), got ' + R.new);
ok(R.d1_n === 6 && R.d1 === 2, `retention: day 1 is 2 of 6 devices old enough (A and F), got ${R.d1} of ${R.d1_n}`);
ok(R.d7_n === 3 && R.d7 === 2, `retention: day 7 is 2 of 3 devices old enough (A and B), got ${R.d7} of ${R.d7_n}`);
ok(Array.isArray(R.weeks) && R.weeks.reduce((a, w) => a + w.new, 0) === 7 && R.weeks.reduce((a, w) => a + w.d1, 0) === 2 && R.weeks.reduce((a, w) => a + w.d7, 0) === 2, 'retention: the weekly cohorts add up to the totals');
ok(F.visited === 7 && F.started === 3 && F.finished === 2 && F.stage1 === 1 && F.boss1 === 1, 'funnel: visited 7, started 3, finished 2, stage 1 cleared 1, boss 1 beaten 1, got ' + JSON.stringify(F));
const L = stats.lastseen, find = (k, ch, st) => L.find(g => g.kind === k && g.ch === ch && g.stage === st);
ok(L.length === 2 && find('visit', null, null) && find('visit', null, null).n === 1 && find('run_start', '1', '1') && find('run_start', '1', '1').n === 1, 'last seen: D left at the menu, E left right after starting a run; nobody else, got ' + JSON.stringify(L));
const P = stats.premium;
ok(P.monthly === 2 && P.lifetime === 1 && P.new === 3 && P.canceled === 1 && P.refunded === 1, 'premium: 2 monthly, 1 lifetime, 3 new, 1 canceled, 1 refunded, got ' + JSON.stringify(P));
ok(stats.installs === 2, 'installs: 2 install events in the 30-day window (the one 40 days ago is out), got ' + stats.installs);
ok(stats.players && stats.runs && stats.days && stats.dropoff && stats.chords && stats.mic, 'the old admin numbers are still there');

// ---- who may call what ----
x = psql('select public.admin_stats(30);', 'authenticated', 'someone@else.com'); ok(x.status && /not allowed/.test(x.err), 'admin_stats refuses a signed-in non-admin');
x = psql('select public.admin_stats(30);', 'anon'); ok(x.status, 'admin_stats refuses anon');
x = psql(`select public.admin_return_funnel(now() - interval '30 days');`, 'authenticated', ADMIN); ok(x.status, 'the internal funnel function cannot be called directly, even by an admin');

// ---- feedback (B-1111): anyone may add, only admins read ----
x = psql(`insert into feedback (did, txt, chapter, screen, ver) values ('dev1', 'Love it', 2, 'settings', 'v0.9');`, 'anon'); ok(!x.status, 'feedback: anon may insert: ' + x.err);
x = psql(`insert into feedback (did, txt) values ('dev1', repeat('x', 1001));`, 'anon'); ok(x.status, 'feedback: more than 1000 characters is refused');
x = psql(`insert into feedback (did, txt) values ('dev1', '   ');`, 'anon'); ok(x.status, 'feedback: an empty text is refused');
x = psql(`insert into feedback (did, txt) values ('dev2', 'From a signed in player');`, 'authenticated', 'someone@else.com'); ok(!x.status, 'feedback: a signed-in player may insert');
x = psql('select count(*) from feedback;', 'anon'); ok(x.status, 'feedback: anon cannot read');
ok(psql('select count(*) from feedback;', 'authenticated', 'someone@else.com').out.split('\n').pop() === '0', 'feedback: a signed-in non-admin sees no rows');
ok(psql('select count(*) from feedback;', 'authenticated', ADMIN).out.split('\n').pop() === '2', 'feedback: an admin sees both rows');

// ---- the player count (B-1104): distinct devices that started a run, rounded down ----
ok(psql('select public.player_count();', 'anon').out.split('\n').pop() === '0', 'player count: 3 devices round down to 0');
must(`insert into events (did, kind) select 'bulk' || g, 'run_start' from generate_series(1, 1234) g;`);
ok(psql('select public.player_count();', 'anon').out.split('\n').pop() === '1200', 'player count: 1237 devices give 1200');
must(`insert into events (did, kind) select 'more' || g, 'run_start' from generate_series(1, 9000) g;`);
ok(psql('select public.player_count();', 'anon').out.split('\n').pop() === '10000', 'player count: 10237 devices give 10000 (thousands above 10,000)');
x = psql('select count(*) from events;', 'anon'); ok(x.status, 'the events table itself stays closed to anon');

// ---- Founder (B-1100): decided on the server from the purchase time, before launch_end() ----
ok(psql('select public.launch_end() = timestamptz \'2026-12-31 21:59:00+00\';').out.split('\n').pop() === 't', 'launch_end() is 2026-12-31 23:59 Israel time (21:59 UTC)');
must(`insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000f1', 'f1@x.com'), ('00000000-0000-4000-8000-0000000000f2', 'f2@x.com'), ('00000000-0000-4000-8000-0000000000f3', 'f3@x.com'), ('00000000-0000-4000-8000-0000000000f4', 'f4@x.com'), ('00000000-0000-4000-8000-0000000000f5', 'f5@x.com');
 insert into entitlements (id, user_id, plan, status, expires_at, purchased_at, created_at) values
 ('f1', '00000000-0000-4000-8000-0000000000f1', 'lifetime', 'active', null, timestamptz '2026-12-31 23:58:00+02', now()),
 ('f2', '00000000-0000-4000-8000-0000000000f2', 'lifetime', 'active', null, timestamptz '2027-01-01 00:00:00+02', now()),
 ('f3', '00000000-0000-4000-8000-0000000000f3', 'monthly', 'canceled', now() - interval '1 day', timestamptz '2026-12-20 10:00:00+00', now()),
 ('f4', '00000000-0000-4000-8000-0000000000f4', 'lifetime', 'revoked', null, timestamptz '2026-12-20 10:00:00+00', now()),
 ('f5', '00000000-0000-4000-8000-0000000000f5', 'lifetime', 'active', null, null, timestamptz '2025-01-01 00:00:00+00');`);
const fnd = n => psql(`select public.is_founder('00000000-0000-4000-8000-0000000000f${n}');`).out.split('\n').pop();
ok(fnd(1) === 't', 'founder: bought at 23:58 on the last day');
ok(fnd(2) === 'f', 'founder: bought just after launch_end() is not a Founder');
ok(fnd(3) === 't', 'founder: a monthly buyer before the end stays a Founder after the plan ended');
ok(fnd(4) === 'f', 'founder: a refunded purchase does not count');
ok(fnd(5) === 't', 'founder: a row without purchased_at falls back to created_at');
ok(psql('select public.is_founder(\'00000000-0000-4000-8000-0000000000f1\');', 'authenticated', 'x@y.com').status !== 0, 'founder: is_founder() cannot be called by a player (only my_premium() does)');
x = psql('select public.my_premium();', 'authenticated', 'x@y.com'); ok(!x.status && /"premium": false/.test(x.out) && /"founder": false/.test(x.out), 'my_premium() answers {premium:false, founder:false} for no purchase: ' + (x.out + x.err));
// ---- B-1159: the free week that starts Premium ----
must(`insert into auth.users (id, email) select ('00000000-0000-4000-8000-0000000000e' || g)::uuid, 'e' || g || '@w.com' from generate_series(1, 4) g;
 insert into entitlements (id, user_id, plan, status, expires_at, purchased_at, unpaid, cancel_at) values
 ('w1', '00000000-0000-4000-8000-0000000000e1', 'monthly', 'trialing', now() + interval '5 days', timestamptz '2026-12-20 10:00Z', true, null),
 ('w2', '00000000-0000-4000-8000-0000000000e2', 'monthly', 'canceled', now() - interval '1 day', timestamptz '2026-12-20 10:00Z', true, null),
 ('w3', '00000000-0000-4000-8000-0000000000e3', 'monthly', 'past_due', now() + interval '20 days', timestamptz '2026-12-20 10:00Z', true, null);
 create or replace function auth.uid() returns uuid language sql stable security definer as $$ select id from auth.users where email = auth.jwt() ->> 'email' $$;`);
const mine = n => JSON.parse(psql('select public.my_premium();', 'authenticated', `e${n}@w.com`).out.split('\n').pop());
let W = mine(1); ok(W.premium && W.status === 'trialing' && W.trial_used && !W.founder, 'free week: Premium, not a Founder before the first payment: ' + JSON.stringify(W));
W = mine(2); ok(!W.premium && W.trial_used && !W.founder, 'free week canceled: locked, no second week, not a Founder: ' + JSON.stringify(W));
W = mine(3); ok(!W.premium && W.trial_used, 'free week whose first charge failed: locked: ' + JSON.stringify(W));
W = mine(4); ok(!W.premium && W.trial_used === false, 'a new account may start a free week: ' + JSON.stringify(W));
must(`update entitlements set status = 'active', unpaid = false where id = 'w1';`); ok(mine(1).founder, 'free week started before launch_end() and paid later: a Founder');
// ---- XP rewards, shop, invites, league (B-1140 to B-1146) ----
// auth.uid() reads the email's row here, so each call below is made by a real player
must(`create or replace function auth.uid() returns uuid language sql stable security definer as $$ select id from auth.users where email = auth.jwt() ->> 'email' $$;
 insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000a1', '${ADMIN}'), ('00000000-0000-4000-8000-0000000000a2', 'barshuker@gmail.com');`);
const BAR = 'barshuker@gmail.com', call = (sql, who) => { const q = psql('select public.' + sql + ';', 'authenticated', who); return q.status ? { err: q.err } : JSON.parse(q.out.split('\n').pop()); };
ok(/not open yet/.test(call('meta_state()', 'a@x.com').err || ''), 'meta: a player who is not an admin gets nothing while meta_live() is false');
ok(psql('select public.meta_state();', 'anon').status !== 0, 'meta: anon cannot call it');
ok(psql('select coins from player_meta;', 'authenticated', ADMIN).status !== 0 && psql(`update player_meta set coins = 999;`, 'authenticated', ADMIN).status !== 0, 'meta: the tables are closed, even to an admin');
ok(psql(`select public.meta_out('00000000-0000-4000-8000-0000000000a1');`, 'authenticated', 'a@x.com').status !== 0, 'meta: another player\'s state cannot be read');
let M = call('meta_state()', ADMIN); ok(M.coins === 0 && M.freezes === 0 && M.items.length === 0 && /^[0-9A-F]{8}$/.test(M.code) && M.na >= 0 && M.na < 24, 'meta: a new row: ' + JSON.stringify(M));
M = call('meta_level(4)', ADMIN); ok(M.coins === 150 && M.got === 150 && M.paid_lv === 4, 'level 4 pays 3 x 50 coins: ' + JSON.stringify(M));
M = call('meta_level(4)', ADMIN); ok(M.coins === 150 && M.got === 0, 'the same level is paid once');
M = call('meta_level(99)', ADMIN); ok(M.coins === 500, 'at most 10 levels a day are paid, got ' + M.coins);
M = call(`meta_box('box')`, ADMIN); ok(M.got >= 20 && M.got <= 100 && M.boxes.includes('box'), 'the box pays coins: ' + JSON.stringify(M));
ok(/already opened/.test(call(`meta_box('box')`, ADMIN).err || ''), 'one box a day');
ok(call(`meta_box('pbox')`, ADMIN).boxes.length === 2, 'Premium (an admin counts) opens a second box');
ok(/no such box/.test(call(`meta_box('x')`, ADMIN).err || ''), 'an unknown box is refused');
must(`delete from meta_items; update player_meta set coins = 700, freezes = 1;`);
const day = +must('select public.meta_day();'), deal = day % 6, pr = [150, 150, 300, 600, 300, 600];
M = call(`meta_buy('kit_gold')`, ADMIN); ok(M.coins === 700 - (deal === 3 ? 480 : 600) && M.items.includes('kit_gold'), 'buying takes the price: ' + JSON.stringify(M));
ok(/already yours/.test(call(`meta_buy('kit_gold')`, ADMIN).err || ''), 'an item is bought once');
ok(/not enough/.test(call(`meta_buy('e_rose')`, ADMIN).err || ''), 'no credit');
ok(/not for sale/.test(call(`meta_buy('kit_duet')`, ADMIN).err || ''), 'the invite skin is not for sale');
ok(call(`meta_wear('skin', 'kit_gold')`, ADMIN).skin === 'kit_gold' && /not yours/.test(call(`meta_wear('skin', 'kit_dusk')`, ADMIN).err || '') && /not yours/.test(call(`meta_wear('fx', 'kit_gold')`, ADMIN).err || ''), 'only an owned item of that kind is worn');
must('update player_meta set coins = 1000;'); { const id = ['kit_frost', 'kit_ever', 'kit_dusk', 'kit_gold', 'e_ice', 'e_rose'][deal]; must(`delete from meta_items where item = '${id}'; delete from meta_ledger where ref = '${id}';`); ok(call(`meta_buy('${id}')`, ADMIN).coins === 1000 - pr[deal] * .8, 'the deal of the day is 20% off'); }
M = call(`meta_freeze(${day - 2})`, ADMIN); ok(M.ok && M.freezes === 0, 'a freeze is used');
ok(call(`meta_freeze(${day - 2})`, ADMIN).ok === true && call(`meta_freeze(${day - 1})`, ADMIN).ok === false, 'the same day costs nothing more; without a freeze it says no');
ok(call('meta_nick(3, 5)', ADMIN).na === 3 && call('meta_nick(24, 0)', ADMIN).err, 'the nickname comes from the lists');
ok(call(`meta_test_pack('p2')`, ADMIN).got === 550, 'a test coin pack (admins)');
// invites
call('meta_state()', BAR); const code = call('meta_state()', ADMIN).code;
ok(call(`meta_join('${code}')`, ADMIN).join === 'self' && call(`meta_join('nope')`, BAR).join === 'unknown', 'a wrong code and your own code are refused');
ok(call(`meta_join('${code.toLowerCase()}')`, BAR).join === 'ok' && call(`meta_join('${code}')`, BAR).join === 'already', 'a friend joins once');
ok(call('meta_invite_check()', BAR).got === 0, 'no reward before the first boss');
must(`insert into progress (user_id, data) values ('00000000-0000-4000-8000-0000000000a2', '{"prog":{"ch":{"1":{"0":{"stars":2,"best":10}}}}}');`);
M = call('meta_invite_check()', BAR); ok(M.got === 100 && call('meta_invite_check()', BAR).got === 0, 'the friend gets 100 coins once');
M = call('meta_state()', ADMIN); ok(M.items.includes('kit_duet') && M.friends === 1, 'the inviter gets the Duet skin');
// the league
let LG = call('league_sync(120)', ADMIN); ok(LG.league === 0 && LG.rows.length === 1 && LG.rows[0].me && LG.rows[0].xp === 120, 'league: the first week: ' + JSON.stringify(LG));
LG = call('league_sync(300)', BAR); ok(LG.rows.length === 2 && LG.rows[0].xp === 300 && LG.rows[0].me && LG.friends.length === 2, 'league: both in one group, by XP; the friends board has both');
ok(call('league_sync(50)', BAR).rows[0].xp === 300, 'league: the week\'s XP never goes down');
must(`update league_weeks set week = week - 7;`); LG = call('league_sync(5)', BAR); ok(LG.league === 1 && LG.last.up && LG.last.rank === 1, 'league: the top 3 move up: ' + JSON.stringify(LG));
ok(call('league_leave(true)', BAR).out && call('league_sync(9)', BAR).out && call('league_sync(9)', ADMIN).friends.length === 1, 'league: leaving hides the player');
must(`insert into auth.users (id, email) select ('00000000-0000-4000-9000-' || lpad(g::text, 12, '0'))::uuid, 'l' || g from generate_series(1, 20) g; insert into player_meta (user_id, na, nb, code) select id, 1, 1, email from auth.users where email like 'l%' and email !~ '@';
 insert into league_weeks (week, user_id, league, grp, xp) select date_trunc('week', now() at time zone 'UTC')::date, id, 0, 1, 5 from auth.users where email ~ '^l[0-9]+$' limit 15; delete from league_weeks where user_id = '00000000-0000-4000-8000-0000000000a1';`);
ok(call('league_sync(9)', ADMIN).rows.length === 1, 'league: a full group of 15 opens a new one');
x = psql('select public.delete_my_data();', 'authenticated', BAR); ok(!x.status && must(`select (select count(*) from player_meta where user_id = '00000000-0000-4000-8000-0000000000a2') + (select count(*) from meta_ledger where user_id = '00000000-0000-4000-8000-0000000000a2') + (select count(*) from league_weeks where user_id = '00000000-0000-4000-8000-0000000000a2');`) === '0', 'delete_my_data removes the player\'s coins, items and league rows: ' + x.err);
// B-1154: the payment functions write as service_role with only the rights schema.sql gives; a late (older) event must not overwrite a newer one
const S1 = "'f3', '00000000-0000-4000-8000-0000000000f3', 'monthly'";
x = psql(`insert into entitlements (id, user_id, plan, status, event_at, cancel_at) values (${S1}, 'active', now(), null) on conflict (id) do nothing; update entitlements set status = 'canceled', event_at = timestamptz '2026-12-25 10:00Z' where id = 'f3' and (event_at is null or event_at <= '2026-12-25 10:00Z'); update entitlements set status = 'active' where id = 'f3' and (event_at is null or event_at <= '2026-12-25 09:00Z'); select status from entitlements where id = 'f3';`, 'service_role');
ok(!x.status && x.out.split('\n').pop() === 'canceled', 'service_role can write entitlements, and an older event does not bring a canceled plan back: ' + x.out + x.err);
stop();
console.log(bad ? bad + ' sql check(s) failed' : 'sql: admin numbers, feedback rules and player count OK');
process.exit(bad ? 1 : 0);
