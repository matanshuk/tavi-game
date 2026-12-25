-- Tavi cloud database (B-1074 to B-1077). Run once in the Supabase SQL editor; safe to run again.
-- Setup in Supabase: Authentication > Providers: enable Google only (turn email sign-ups off, so nobody can claim an admin email without Google);
-- Authentication > URL configuration: add the game's address (https://tavichords.com/) to the redirect URLs.
-- The publishable (anon) key goes in src/js/17-cloud.js (CLOUD.key). The service-role key never goes in the repo.

create table if not exists public.progress (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz default now()
);
create table if not exists public.events (
  id bigint generated always as identity primary key,
  at timestamptz default now(),
  did text not null,
  kind text not null,
  data jsonb
);
create index if not exists events_at_idx on public.events (at);
create index if not exists events_kind_idx on public.events (kind, at);
create table if not exists public.admins (email text primary key);

-- the admins: lower case, compared lower case. Only here, never in the page.
insert into public.admins (email) values ('matanshuker2153@gmail.com'), ('barshuker@gmail.com') on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.admins where email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

alter table public.progress enable row level security;
alter table public.events enable row level security;
alter table public.admins enable row level security;

-- progress: each player sees and changes only their own row
drop policy if exists progress_select on public.progress;
create policy progress_select on public.progress for select to authenticated using (user_id = auth.uid());
drop policy if exists progress_insert on public.progress;
create policy progress_insert on public.progress for insert to authenticated with check (user_id = auth.uid());
drop policy if exists progress_update on public.progress;
create policy progress_update on public.progress for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists progress_delete on public.progress;
create policy progress_delete on public.progress for delete to authenticated using (user_id = auth.uid());

-- events: anyone may add (small, anonymous), only admins may read
drop policy if exists events_insert on public.events;
create policy events_insert on public.events for insert to anon, authenticated
  with check (length(kind) <= 32 and length(did) <= 64 and (data is null or pg_column_size(data) < 8000));
drop policy if exists events_select on public.events;
create policy events_select on public.events for select to authenticated using (public.is_admin());

-- admins: no policy = nobody can read or write it through the API (the functions above read it as the owner)
revoke all on public.admins from anon, authenticated;
revoke all on public.progress from anon;
revoke all on public.events from anon, authenticated;
grant select, insert, update, delete on public.progress to authenticated;
grant insert on public.events to anon, authenticated;
grant select on public.events to authenticated;

-- B-1110: who comes back and where players drop off. Per anonymous device id (events.did); devices whose FIRST event is on or after `since`.
--   retention: new devices, and of those the ones seen again on day 1 (the next calendar day, UTC) and on days 1 to 7; the *_n numbers are the devices old
--   enough to have had the chance (a device first seen yesterday cannot have returned on day 7 yet), so a rate is d1 / d1_n. `weeks` is the same by first-visit week (Monday).
--   funnel: of those devices, how many started a run, finished one (won or lost), cleared story stage 1 (ch 1 stage 0), beat boss 1 (ch 1 boss = stage 3, won).
--   lastseen: devices that never came back (no event on a later day, first seen before today), grouped by their last event.
-- Internal: only admin_stats() calls it (after is_admin()); nobody else can execute it.
create or replace function public.admin_return_funnel(since timestamptz) returns jsonb
language sql security definer stable set search_path = public as $$
  with ev as (select id, did, kind, data, at, (at at time zone 'UTC')::date as day from events),
  t as (select (now() at time zone 'UTC')::date as today),
  cohort as (select did, min(at) as first_at, min(day) as first_day from ev group by did having min(at) >= since),
  ret as (select c.did, c.first_day,
      coalesce(bool_or(e.day = c.first_day + 1), false) as d1,
      coalesce(bool_or(e.day between c.first_day + 1 and c.first_day + 7), false) as d7,
      coalesce(bool_or(e.day > c.first_day), false) as back
    from cohort c join ev e on e.did = c.did group by c.did, c.first_day),
  fun as (select r.did,
      exists (select 1 from ev e where e.did = r.did and e.kind = 'run_start') as started,
      exists (select 1 from ev e where e.did = r.did and e.kind = 'run_end' and e.data ->> 'result' in ('win', 'lose')) as finished,
      exists (select 1 from ev e where e.did = r.did and e.kind = 'stage_clear' and e.data ->> 'mode' = 'story' and e.data ->> 'ch' = '1' and e.data ->> 'stage' = '0') as stage1,
      exists (select 1 from ev e where e.did = r.did and e.kind = 'run_end' and e.data ->> 'mode' = 'story' and e.data ->> 'ch' = '1' and e.data ->> 'stage' = '3' and e.data ->> 'result' = 'win') as boss1
    from ret r),
  last_ev as (select distinct on (e.did) e.did, e.kind, e.data from ev e where e.did in (select did from ret) order by e.did, e.at desc, e.id desc),
  gone as (select l.kind, case when l.kind in ('run_start', 'stage_clear', 'run_end') then l.data ->> 'ch' end as ch,
      case when l.kind in ('run_start', 'stage_clear', 'run_end') then l.data ->> 'stage' end as stage,
      case when l.kind = 'run_end' then l.data ->> 'result' end as result
    from last_ev l join ret r on r.did = l.did, t where not r.back and r.first_day < t.today)
  select jsonb_build_object(
    'retention', jsonb_build_object(
      'new', (select count(*) from ret),
      'd1_n', (select count(*) from ret, t where first_day + 1 <= t.today),
      'd1', (select count(*) from ret, t where d1 and first_day + 1 <= t.today),
      'd7_n', (select count(*) from ret, t where first_day + 7 <= t.today),
      'd7', (select count(*) from ret, t where d7 and first_day + 7 <= t.today),
      'weeks', (select coalesce(jsonb_agg(w order by w ->> 'week'), '[]'::jsonb) from (
        select jsonb_build_object('week', to_char(date_trunc('week', first_day), 'YYYY-MM-DD'), 'new', count(*),
          'd1_n', count(*) filter (where first_day + 1 <= t.today), 'd1', count(*) filter (where d1 and first_day + 1 <= t.today),
          'd7_n', count(*) filter (where first_day + 7 <= t.today), 'd7', count(*) filter (where d7 and first_day + 7 <= t.today)) as w
        from ret, t group by date_trunc('week', first_day)) x)),
    'funnel', jsonb_build_object(
      'visited', (select count(*) from fun), 'started', (select count(*) from fun where started), 'finished', (select count(*) from fun where finished),
      'stage1', (select count(*) from fun where stage1), 'boss1', (select count(*) from fun where boss1)),
    'lastseen', (select coalesce(jsonb_agg(g order by (g ->> 'n')::int desc), '[]'::jsonb) from (
      select jsonb_build_object('kind', kind, 'ch', ch, 'stage', stage, 'result', result, 'n', count(*)) as g
      from gone group by kind, ch, stage, result order by count(*) desc limit 10) q));
$$;
revoke execute on function public.admin_return_funnel(timestamptz) from public, anon, authenticated;

-- admin numbers: one jsonb, only for admins
create or replace function public.admin_stats(days int default 14) returns jsonb
language plpgsql security definer stable set search_path = public as $$
declare d int := greatest(1, least(coalesce(days, 14), 365)); since timestamptz := now() - make_interval(days => d); res jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select jsonb_build_object(
    'players', jsonb_build_object(
      'total', (select count(distinct did) from events where at >= since),
      'returning', (select count(*) from (select did from events where at >= since group by did having count(distinct at::date) >= 2) r)),
    'runs', jsonb_build_object(
      'started', (select count(*) from events where kind = 'run_start' and at >= since),
      'finished', (select count(*) from events where kind = 'run_end' and data ->> 'result' in ('win', 'lose') and at >= since),
      'won', (select count(*) from events where kind = 'run_end' and data ->> 'result' = 'win' and at >= since)),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('d', to_char(g.day, 'YYYY-MM-DD'), 'players', coalesce(x.players, 0), 'runs', coalesce(x.runs, 0)) order by g.day), '[]'::jsonb)
      from generate_series((now()::date - (d - 1)), now()::date, interval '1 day') as g(day)
      left join (select at::date as day, count(distinct did) as players, count(*) filter (where kind = 'run_start') as runs from events where at >= since group by 1) x on x.day = g.day::date),
    'dropoff', (select coalesce(jsonb_agg(t order by (t ->> 'ch')::int, (t ->> 'stage')::int), '[]'::jsonb) from (
      select jsonb_build_object('ch', ch, 'stage', stage,
        'clear', count(*) filter (where kind = 'stage_clear'),
        'win', count(*) filter (where kind = 'run_end' and data ->> 'result' = 'win'),
        'lose', count(*) filter (where kind = 'run_end' and data ->> 'result' = 'lose'),
        'quit', count(*) filter (where kind = 'run_end' and data ->> 'result' = 'quit')) as t
      from (select kind, data, (data ->> 'ch')::int as ch, (data ->> 'stage')::int as stage from events
            where at >= since and kind in ('stage_clear', 'run_end') and data ->> 'mode' = 'story' and (data ->> 'ch') ~ '^\d{1,2}$' and (data ->> 'stage') ~ '^\d$') e
      group by ch, stage) s),
    'chords', (select coalesce(jsonb_agg(c order by (c ->> 'asked')::int desc), '[]'::jsonb) from (
      select jsonb_build_object('input', input, 'chord', chord, 'asked', sum(asked), 'hit', sum(hit)) as c from (
        select coalesce(e.data ->> 'input', '?') as input, v.key as chord, (v.value ->> 0)::int as asked, (v.value ->> 1)::int as hit
        from events e, lateral jsonb_each(case when jsonb_typeof(e.data -> 'chords') = 'object' then e.data -> 'chords' else '{}'::jsonb end) v
        where e.kind = 'run_end' and e.at >= since and jsonb_typeof(v.value) = 'array' and (v.value ->> 0) ~ '^\d{1,6}$' and (v.value ->> 1) ~ '^\d{1,6}$') q
      group by input, chord order by sum(asked) desc limit 200) z),
    'installs', (select count(*) from events where kind = 'install' and at >= since),   -- B-1113: the page was added to the home screen
    'mic', jsonb_build_object(
      'checks', (select count(*) from events where kind = 'mic_check' and at >= since),
      'heard_avg', (select coalesce(avg((data ->> 'heard')::numeric) filter (where (data ->> 'heard') ~ '^\d{1,3}$'), 0) from events where kind = 'mic_check' and at >= since)),
    'premium', jsonb_build_object(   -- B-1095: from entitlements
      'monthly', (select count(*) from entitlements where product = 'premium' and plan = 'monthly' and status in ('active', 'past_due') and not unpaid),
      'trial', (select count(*) from entitlements where product = 'premium' and status = 'trialing'),   -- B-1159: free weeks running now
      'lifetime', (select count(*) from entitlements where product = 'premium' and plan = 'lifetime' and status = 'active'),
      'new', (select count(*) from entitlements where product = 'premium' and created_at >= since and status <> 'revoked'),
      'canceled', (select count(*) from entitlements where product = 'premium' and status = 'canceled' and updated_at >= since),
      'refunded', (select count(*) from entitlements where product = 'premium' and status = 'revoked' and updated_at >= since))
  ) || public.admin_return_funnel(now() - make_interval(days => greatest(d, 28))) into res;   -- B-1110: retention, first-run funnel, where devices were last seen (new devices of the last 4 weeks at least, so day 7 has devices old enough)
  return res;
end $$;

-- "Delete my cloud data" (privacy note): the signed-in player's progress, and the play numbers sent from the device code they pass
create or replace function public.delete_my_data(p_did text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  delete from public.progress where user_id = auth.uid();
  delete from public.league_weeks where user_id = auth.uid();
  delete from public.meta_items where user_id = auth.uid();
  delete from public.meta_ledger where user_id = auth.uid();
  delete from public.player_meta where user_id = auth.uid();
  if p_did is not null and length(p_did) between 1 and 64 then delete from public.events where did = p_did; end if;
end $$;

revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.admin_stats(int) from public, anon;
revoke execute on function public.delete_my_data(text) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_stats(int) to authenticated;
grant execute on function public.delete_my_data(text) to authenticated;

-- ---------- Feedback (B-1111): "Tell us what you think" ----------
-- Anonymous like events: a device id, the words, the chapter and screen it was sent from. Anyone may add a row (small), only admins may read.
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  at timestamptz default now(),
  did text not null,
  txt text not null,
  chapter int,
  screen text,
  ver text
);
create index if not exists feedback_at_idx on public.feedback (at);
alter table public.feedback enable row level security;
drop policy if exists feedback_insert on public.feedback;
create policy feedback_insert on public.feedback for insert to anon, authenticated
  with check (length(btrim(txt)) between 1 and 1000 and length(did) <= 64 and (screen is null or length(screen) <= 32) and (ver is null or length(ver) <= 32) and (chapter is null or chapter between 0 and 99));
drop policy if exists feedback_select on public.feedback;
create policy feedback_select on public.feedback for select to authenticated using (public.is_admin());
revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to anon, authenticated;
grant select on public.feedback to authenticated;

-- ---------- The number of players (B-1104) ----------
-- Real data only: distinct devices that started a run, rounded DOWN (hundreds below 10,000, thousands above), so the page can say "1,200+ players".
-- The page shows it only above its own threshold (PLAYERS_MIN in 17-cloud.js, 500) and caches it for a day. Public: it returns one number and nothing else.
create or replace function public.player_count() returns int
language sql security definer stable set search_path = public as $$
  select case when n >= 10000 then (n / 1000) * 1000 else (n / 100) * 100 end
  from (select count(distinct did)::int as n from events where kind = 'run_start') c;
$$;
revoke execute on function public.player_count() from public;
grant execute on function public.player_count() to anon, authenticated;

-- ---------- Premium (B-1092) ----------
-- One row per Paddle purchase: id = the subscription id (monthly) or the transaction id (lifetime).
-- Only the paddle-webhook Edge Function writes here (service role); a player reads only their own rows.
create table if not exists public.entitlements (
  id text primary key,
  user_id uuid not null references auth.users on delete cascade,
  product text not null default 'premium',
  plan text not null check (plan in ('monthly', 'lifetime')),
  status text not null,            -- active | trialing | past_due | paused | canceled | revoked
  expires_at timestamptz,          -- monthly: end of the paid period; lifetime: null
  paddle_customer text,
  paddle_txn text,
  updated_at timestamptz default now()
);
alter table public.entitlements add column if not exists created_at timestamptz default now();   -- B-1095: "new this period" (rows from before this column get the day it was added)
create index if not exists entitlements_user_idx on public.entitlements (user_id);
alter table public.entitlements enable row level security;
drop policy if exists entitlements_select on public.entitlements;
create policy entitlements_select on public.entitlements for select to authenticated using (user_id = auth.uid());
revoke all on public.entitlements from anon, authenticated;
grant select on public.entitlements to authenticated;
grant select, insert, update on public.entitlements to service_role;   -- B-1154: spelled out, because this project does not give new tables to the service role by default (the first live purchase failed on it)
alter table public.entitlements add column if not exists event_at timestamptz;    -- B-1154: when Paddle's last applied event happened; an older event that arrives late (a retry) never overwrites a newer one
alter table public.entitlements add column if not exists cancel_at timestamptz;   -- B-1154: the player asked to cancel at the end of the period: still active until then, will not renew

alter table public.entitlements add column if not exists unpaid boolean not null default false;   -- B-1159: a subscription in its free week (or canceled in it): nothing was charged yet

-- B-1100 Founder: whoever bought Premium (either plan) before the launch bonus ended is a Founder, for good (even after a cancel; not after a refund).
-- A free week counts once it is paid for (B-1159): started before the end and charged after it is a Founder, canceled inside the week is not.
-- The decision is made here, on the server, from the purchase time: purchased_at is Paddle's own time (the webhook and paddle-confirm fill it); rows without it use created_at.
-- launch_end() is the one place on the server for the date; the page has the same date in LAUNCH_END (src/js/17-cloud.js), and tests/checks/check-data.js checks the two agree.
alter table public.entitlements add column if not exists purchased_at timestamptz;
create or replace function public.launch_end() returns timestamptz
language sql immutable as $$ select timestamptz '2026-12-31 23:59:00+02' $$;   -- 2026-12-31 23:59 Israel time (UTC+2 in winter)
create or replace function public.is_founder(p_user uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.entitlements e
    where e.user_id = p_user and e.product = 'premium' and e.status <> 'revoked' and not e.unpaid
      and coalesce(e.purchased_at, e.created_at) < public.launch_end());
$$;
revoke execute on function public.is_founder(uuid) from public, anon, authenticated;   -- only my_premium() calls it

-- The player's Premium state. Admins count as Premium (testing). `founder` is true for a Founder (see above), Premium or not.
-- Premium while: a lifetime purchase is active, a subscription is active / trialing / past due (Paddle retries the card), or a canceled one is still inside its paid period.
-- B-1159: a free week whose first charge failed (past due, nothing ever paid) is not Premium. trial_used: this account had Premium or a free week before, so the page offers the normal monthly price.
create or replace function public.my_premium() returns jsonb
language sql security definer stable set search_path = public as $$
  select case when public.is_admin() then jsonb_build_object('premium', true, 'plan', 'admin', 'founder', false)
  else coalesce((
    select jsonb_build_object('premium', true, 'plan', e.plan, 'status', e.status, 'expires_at', e.expires_at, 'ending', e.cancel_at is not null, 'trial_used', true, 'founder', public.is_founder(auth.uid()))
    from public.entitlements e
    where e.user_id = auth.uid() and e.product = 'premium' and e.status <> 'revoked' and not (e.unpaid and e.status = 'past_due')
      and (e.status in ('active', 'trialing', 'past_due') or e.expires_at > now())
    order by (e.plan = 'lifetime') desc, e.expires_at desc nulls first limit 1),
    jsonb_build_object('premium', false, 'trial_used', exists (select 1 from public.entitlements u where u.user_id = auth.uid() and u.product = 'premium'), 'founder', public.is_founder(auth.uid()))) end;
$$;
revoke execute on function public.my_premium() from public, anon;
grant execute on function public.my_premium() to authenticated;

-- ---------- XP rewards, shop, invites, league (B-1140 to B-1146) ----------
-- Everything goes through the meta_* functions: the tables have no policies, so nobody reads or writes them directly.
-- meta_live() is the switch: false = only admins get anything. The page has the same switch (META_LIVE in src/js/36-meta.js; tests/checks/check-data.js checks the two agree).
-- XP itself is counted in the game (like every play number) and travels in progress.data; coins, items and freezes exist only here.
create or replace function public.meta_live() returns boolean language sql immutable as $$ select false $$;
create table if not exists public.player_meta (
  user_id uuid primary key references auth.users on delete cascade,
  coins int not null default 0 check (coins >= 0),
  freezes int not null default 0 check (freezes between 0 and 3),
  paid_lv int not null default 1,               -- the level up to which level rewards were paid
  skin text not null default '', fx text not null default '',
  na smallint not null, nb smallint not null,   -- the nickname: two numbers into the word lists of the page, never typed text
  code text not null unique,                    -- the personal invite code
  invited_by uuid references auth.users on delete set null,
  inv_done boolean not null default false,
  league_out boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.meta_items (user_id uuid not null references auth.users on delete cascade, item text not null, at timestamptz not null default now(), primary key (user_id, item));
create table if not exists public.meta_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null, ref text not null, coins int not null default 0, at timestamptz not null default now(),
  unique (user_id, kind, ref)                   -- a reward is paid once
);
create table if not exists public.league_weeks (
  week date not null, user_id uuid not null references auth.users on delete cascade,
  league smallint not null default 0, grp int not null, xp int not null default 0, primary key (week, user_id)
);
create index if not exists league_weeks_grp_idx on public.league_weeks (week, league, grp);
alter table public.player_meta enable row level security;
alter table public.meta_items enable row level security;
alter table public.meta_ledger enable row level security;
alter table public.league_weeks enable row level security;
revoke all on public.player_meta, public.meta_items, public.meta_ledger, public.league_weeks from anon, authenticated;

-- the catalogue: the prices that count (the page only shows them)
create or replace function public.meta_shop() returns table (n int, item text, kind text, price int, how text) language sql immutable as $$
  values (0, 'kit_frost', 'skin', 150, 'shop'), (1, 'kit_ever', 'skin', 150, 'shop'), (2, 'kit_dusk', 'skin', 300, 'shop'), (3, 'kit_gold', 'skin', 600, 'shop'),
         (4, 'e_ice', 'fx', 300, 'shop'), (5, 'e_rose', 'fx', 600, 'shop'), (6, 'kit_night', 'skin', 0, 'box'), (7, 'e_lime', 'fx', 0, 'box'), (8, 'kit_duet', 'skin', 0, 'invite')
$$;
create or replace function public.meta_day() returns int language sql stable as $$ select floor(extract(epoch from now()) / 86400)::int $$;
-- who is calling, or an error; makes the player's row on the first call
create or replace function public.meta_me() returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if not (public.meta_live() or public.is_admin()) then raise exception 'not open yet' using errcode = '42501'; end if;
  insert into player_meta (user_id, na, nb, code) values (me, floor(random() * 24)::int, floor(random() * 24)::int, upper(substr(md5(me::text || random()::text), 1, 8))) on conflict (user_id) do nothing;
  return me;
end $$;
create or replace function public.meta_out(me uuid) returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object('coins', m.coins, 'freezes', m.freezes, 'paid_lv', m.paid_lv, 'skin', m.skin, 'fx', m.fx, 'na', m.na, 'nb', m.nb, 'code', m.code, 'invited', m.invited_by is not null, 'inv_done', m.inv_done,
    'friends', (select count(*) from player_meta f where f.invited_by = me and f.inv_done), 'day', public.meta_day(),
    'items', coalesce((select jsonb_agg(i.item order by i.at) from meta_items i where i.user_id = me), '[]'::jsonb),
    'boxes', coalesce((select jsonb_agg(l.kind) from meta_ledger l where l.user_id = me and l.kind in ('box', 'pbox') and l.at > now() - interval '2 days' and l.ref::int = public.meta_day()), '[]'::jsonb))
  from player_meta m where m.user_id = me
$$;
create or replace function public.meta_state() returns jsonb language plpgsql security definer set search_path = public as $$
begin return public.meta_out(public.meta_me()); end $$;

-- 50 coins for each new level, at most 10 levels a day
create or replace function public.meta_level(p_level int) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me(); m player_meta; done int; k int;
begin
  select * into m from player_meta where user_id = me for update;
  select coalesce(sum(coins), 0) / 50 into done from meta_ledger where user_id = me and kind = 'level' and at > now() - interval '1 day';
  k := least(coalesce(p_level, 1) - m.paid_lv, 10 - done);
  if k > 0 then
    insert into meta_ledger (user_id, kind, ref, coins) values (me, 'level', (m.paid_lv + k)::text, 50 * k);
    update player_meta set coins = coins + 50 * k, paid_lv = paid_lv + k where user_id = me;
  end if;
  return public.meta_out(me) || jsonb_build_object('got', greatest(k, 0) * 50);
end $$;

-- a reward box: 'box' once a day (all three quests), 'pbox' one more a day for Premium. 20 to 40 coins always; 12 in 100: a streak freeze; 8 in 100: a look (coins instead when it is a double)
create or replace function public.meta_box(p_kind text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me(); m player_meta; c int := 20 + floor(random() * 21)::int; r float := random(); it text; fz boolean := false; dup boolean := false; was int;
begin
  if p_kind not in ('box', 'pbox') then raise exception 'no such box'; end if;
  if p_kind = 'pbox' and not coalesce((public.my_premium() ->> 'premium')::boolean, false) then raise exception 'Premium only' using errcode = '42501'; end if;
  select * into m from player_meta where user_id = me for update;
  insert into meta_ledger (user_id, kind, ref) values (me, p_kind, public.meta_day()::text) on conflict do nothing;
  get diagnostics was = row_count;
  if was = 0 then raise exception 'already opened'; end if;
  if r < .12 then
    if m.freezes < 3 then fz := true; else c := c + 20; end if;
  elsif r < .20 then
    select s.item into it from meta_shop() s where s.how = 'box' or (s.how = 'shop' and s.price <= 300) order by random() limit 1;
    insert into meta_items (user_id, item) values (me, it) on conflict do nothing;
    get diagnostics was = row_count;
    if was = 0 then dup := true; c := c + 60; end if;
  end if;
  update player_meta set coins = coins + c, freezes = freezes + (case when fz then 1 else 0 end) where user_id = me;
  update meta_ledger set coins = c where user_id = me and kind = p_kind and ref = public.meta_day()::text;
  return public.meta_out(me) || jsonb_build_object('got', c, 'freeze', fz, 'item', it, 'dup', dup);
end $$;

create or replace function public.meta_buy(p_item text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me(); m player_meta; s record; pr int;
begin
  select * into s from meta_shop() x where x.item = p_item and x.how = 'shop';
  if s.item is null then raise exception 'not for sale'; end if;
  select * into m from player_meta where user_id = me for update;
  if exists (select 1 from meta_items where user_id = me and item = p_item) then raise exception 'already yours'; end if;
  pr := case when s.n = public.meta_day() % (select count(*) from meta_shop() where how = 'shop')::int then round(s.price * .8)::int else s.price end;   -- the deal of the day
  if m.coins < pr then raise exception 'not enough coins'; end if;
  insert into meta_items (user_id, item) values (me, p_item);
  insert into meta_ledger (user_id, kind, ref, coins) values (me, 'buy', p_item, -pr);
  update player_meta set coins = coins - pr where user_id = me;
  return public.meta_out(me);
end $$;

-- wear something you own ('' = the usual look)
create or replace function public.meta_wear(p_kind text, p_item text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me();
begin
  if p_item <> '' and not exists (select 1 from meta_items i join meta_shop() s on s.item = i.item where i.user_id = me and i.item = p_item and s.kind = p_kind) then raise exception 'not yours'; end if;
  if p_kind = 'skin' then update player_meta set skin = p_item where user_id = me;
  elsif p_kind = 'fx' then update player_meta set fx = p_item where user_id = me;
  else raise exception 'no such kind'; end if;
  return public.meta_out(me);
end $$;

-- use one streak freeze for one missed day (day number, local to the player)
create or replace function public.meta_freeze(p_day int) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me(); was int;
begin
  if p_day is null or p_day < public.meta_day() - 6 or p_day > public.meta_day() + 1 then raise exception 'no such day'; end if;
  perform 1 from player_meta where user_id = me for update;
  if exists (select 1 from meta_ledger where user_id = me and kind = 'freeze' and ref = p_day::text) then return public.meta_out(me) || '{"ok":true}'; end if;
  update player_meta set freezes = freezes - 1 where user_id = me and freezes > 0;
  get diagnostics was = row_count;
  if was = 0 then return public.meta_out(me) || '{"ok":false}'; end if;
  insert into meta_ledger (user_id, kind, ref) values (me, 'freeze', p_day::text);
  return public.meta_out(me) || '{"ok":true}';
end $$;

create or replace function public.meta_nick(p_a int, p_b int) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me();
begin
  if p_a is null or p_b is null or p_a not between 0 and 23 or p_b not between 0 and 23 then raise exception 'no such name'; end if;
  update player_meta set na = p_a, nb = p_b where user_id = me;
  return public.meta_out(me);
end $$;

-- a test purchase of coins: admins only, no money (the real one needs products in Paddle and the webhook)
create or replace function public.meta_test_pack(p_pack text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me(); c int := case p_pack when 'p1' then 100 when 'p2' then 550 when 'p3' then 1200 end;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if c is null then raise exception 'no such pack'; end if;
  insert into meta_ledger (user_id, kind, ref, coins) values (me, 'test', p_pack || ' ' || clock_timestamp()::text, c);
  update player_meta set coins = coins + c where user_id = me;
  return public.meta_out(me) || jsonb_build_object('got', c);
end $$;

-- ---- invites: the friend joins with a code; when the friend beats the first boss, both are rewarded, once ----
create or replace function public.meta_boss1(p_user uuid) returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from progress p, jsonb_each(case when jsonb_typeof(p.data #> '{prog,ch,1}') = 'object' then p.data #> '{prog,ch,1}' else '{}'::jsonb end) t
    where p.user_id = p_user and jsonb_typeof(t.value -> 'stars') = 'number' and (t.value ->> 'stars')::numeric > 0)
$$;
create or replace function public.meta_join(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me(); m player_meta; f player_meta;
begin
  select * into m from player_meta where user_id = me for update;
  select * into f from player_meta where code = upper(trim(coalesce(p_code, '')));
  if f.user_id is null then return public.meta_out(me) || '{"join":"unknown"}'; end if;
  if f.user_id = me then return public.meta_out(me) || '{"join":"self"}'; end if;
  if m.invited_by is not null then return public.meta_out(me) || '{"join":"already"}'; end if;
  if not public.is_admin() and (public.meta_boss1(me) or f.invited_by = me) then return public.meta_out(me) || '{"join":"old"}'; end if;   -- only new players count (admins may try it)
  update player_meta set invited_by = f.user_id where user_id = me;
  return public.meta_out(me) || jsonb_build_object('join', 'ok', 'fa', f.na, 'fb', f.nb);
end $$;
create or replace function public.meta_invite_check() returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me(); m player_meta;
begin
  select * into m from player_meta where user_id = me for update;
  if m.invited_by is null or m.inv_done or not public.meta_boss1(me) then return public.meta_out(me) || '{"got":0}'; end if;
  update player_meta set inv_done = true, coins = coins + 100 where user_id = me;
  insert into meta_ledger (user_id, kind, ref, coins) values (me, 'invited', m.invited_by::text, 100) on conflict do nothing;
  insert into meta_items (user_id, item) values (m.invited_by, 'kit_duet') on conflict do nothing;
  return public.meta_out(me) || '{"got":100}';
end $$;

-- ---- the weekly league: groups of up to 15 in the same league, by the XP of the week (Monday to Sunday, UTC); the top 3 move up, nobody moves down ----
create or replace function public.league_sync(p_xp int) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me(); wk date := date_trunc('week', now() at time zone 'UTC')::date; w league_weeks; l league_weeks; rk int; lg int := 0; g int; up boolean := false; out_ boolean;
begin
  select league_out into out_ from player_meta where user_id = me;
  if out_ then return jsonb_build_object('out', true); end if;
  select * into l from league_weeks where user_id = me and week < wk order by week desc limit 1;
  if l.user_id is not null then
    select count(*) + 1 into rk from league_weeks o where o.week = l.week and o.league = l.league and o.grp = l.grp and o.xp > l.xp;
    up := rk <= 3 and l.xp > 0 and l.league < 4; lg := l.league + (case when up then 1 else 0 end);
  end if;
  select * into w from league_weeks where week = wk and user_id = me;
  if w.user_id is null then
    perform pg_advisory_xact_lock(hashtext('league' || wk::text || lg::text));
    select x.grp into g from league_weeks x where x.week = wk and x.league = lg group by x.grp having count(*) < 15 order by x.grp limit 1;
    if g is null then select coalesce(max(x.grp), 0) + 1 into g from league_weeks x where x.week = wk and x.league = lg; end if;
    insert into league_weeks (week, user_id, league, grp, xp) values (wk, me, lg, g, 0) on conflict do nothing;
  end if;
  update league_weeks set xp = greatest(xp, least(coalesce(p_xp, 0), 20000)) where week = wk and user_id = me returning * into w;
  return jsonb_build_object('league', w.league, 'ends', extract(epoch from (wk + 7)::timestamp at time zone 'UTC')::bigint,
    'last', case when l.user_id is null then null else jsonb_build_object('week', l.week, 'rank', rk, 'xp', l.xp, 'league', l.league, 'up', up) end,
    'rows', (select jsonb_agg(jsonb_build_object('na', m.na, 'nb', m.nb, 'skin', m.skin, 'xp', o.xp, 'me', o.user_id = me) order by o.xp desc, m.created_at) from league_weeks o join player_meta m using (user_id) where o.week = wk and o.league = w.league and o.grp = w.grp and not m.league_out),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('na', m.na, 'nb', m.nb, 'skin', m.skin, 'xp', coalesce(o.xp, 0), 'me', m.user_id = me) order by coalesce(o.xp, 0) desc)
      from player_meta m left join league_weeks o on o.user_id = m.user_id and o.week = wk
      where not m.league_out and (m.user_id = me or m.invited_by = me or m.user_id = (select invited_by from player_meta where user_id = me))), '[]'::jsonb));
end $$;
create or replace function public.league_leave(p_out boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := public.meta_me();
begin update player_meta set league_out = coalesce(p_out, false) where user_id = me; return jsonb_build_object('out', coalesce(p_out, false)); end $$;

revoke execute on function public.meta_me(), public.meta_out(uuid), public.meta_boss1(uuid) from public, anon, authenticated;   -- only the functions below call them
revoke execute on function public.meta_state(), public.meta_level(int), public.meta_box(text), public.meta_buy(text), public.meta_wear(text, text), public.meta_freeze(int), public.meta_nick(int, int), public.meta_test_pack(text),
  public.meta_join(text), public.meta_invite_check(), public.league_sync(int), public.league_leave(boolean) from public, anon;
grant execute on function public.meta_state(), public.meta_level(int), public.meta_box(text), public.meta_buy(text), public.meta_wear(text, text), public.meta_freeze(int), public.meta_nick(int, int), public.meta_test_pack(text),
  public.meta_join(text), public.meta_invite_check(), public.league_sync(int), public.league_leave(boolean) to authenticated;
