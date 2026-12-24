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
      'monthly', (select count(*) from entitlements where product = 'premium' and plan = 'monthly' and status in ('active', 'trialing', 'past_due')),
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

-- B-1100 Founder: whoever bought Premium (either plan) before the launch bonus ended is a Founder, for good (even after a cancel; not after a refund).
-- The decision is made here, on the server, from the purchase time: purchased_at is Paddle's own time (the webhook and paddle-confirm fill it); rows without it use created_at.
-- launch_end() is the one place on the server for the date; the page has the same date in LAUNCH_END (src/js/17-cloud.js), and tests/checks/check-data.js checks the two agree.
alter table public.entitlements add column if not exists purchased_at timestamptz;
create or replace function public.launch_end() returns timestamptz
language sql immutable as $$ select timestamptz '2026-12-31 23:59:00+02' $$;   -- 2026-12-31 23:59 Israel time (UTC+2 in winter)
create or replace function public.is_founder(p_user uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.entitlements e
    where e.user_id = p_user and e.product = 'premium' and e.status <> 'revoked'
      and coalesce(e.purchased_at, e.created_at) < public.launch_end());
$$;
revoke execute on function public.is_founder(uuid) from public, anon, authenticated;   -- only my_premium() calls it

-- The player's Premium state. Admins count as Premium (testing). `founder` is true for a Founder (see above), Premium or not.
-- Premium while: a lifetime purchase is active, a subscription is active / trialing / past due (Paddle retries the card), or a canceled one is still inside its paid period.
-- The free week (reverse trial) is not here: it is counted on the device from prog.trial0 and never grants a purchase.
create or replace function public.my_premium() returns jsonb
language sql security definer stable set search_path = public as $$
  select case when public.is_admin() then jsonb_build_object('premium', true, 'plan', 'admin', 'founder', false)
  else coalesce((
    select jsonb_build_object('premium', true, 'plan', e.plan, 'status', e.status, 'expires_at', e.expires_at, 'ending', e.cancel_at is not null, 'founder', public.is_founder(auth.uid()))
    from public.entitlements e
    where e.user_id = auth.uid() and e.product = 'premium' and e.status <> 'revoked'
      and (e.status in ('active', 'trialing', 'past_due') or e.expires_at > now())
    order by (e.plan = 'lifetime') desc, e.expires_at desc nulls first limit 1),
    jsonb_build_object('premium', false, 'founder', public.is_founder(auth.uid()))) end;
$$;
revoke execute on function public.my_premium() from public, anon;
grant execute on function public.my_premium() to authenticated;
