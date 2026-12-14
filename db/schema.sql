-- Tavi cloud database (B-1074 to B-1077). Run once in the Supabase SQL editor; safe to run again.
-- Setup in Supabase: Authentication > Providers: enable Google only (turn email sign-ups off, so nobody can claim an admin email without Google);
-- Authentication > URL configuration: add the game's address (https://matanshuk.github.io/tavi-game/) to the redirect URLs.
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
    'mic', jsonb_build_object(
      'checks', (select count(*) from events where kind = 'mic_check' and at >= since),
      'heard_avg', (select coalesce(avg((data ->> 'heard')::numeric) filter (where (data ->> 'heard') ~ '^\d{1,3}$'), 0) from events where kind = 'mic_check' and at >= since))
  ) into res;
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
create index if not exists entitlements_user_idx on public.entitlements (user_id);
alter table public.entitlements enable row level security;
drop policy if exists entitlements_select on public.entitlements;
create policy entitlements_select on public.entitlements for select to authenticated using (user_id = auth.uid());
revoke all on public.entitlements from anon, authenticated;
grant select on public.entitlements to authenticated;

-- The player's Premium state. Admins count as Premium (testing).
-- Premium while: a lifetime purchase is active, a subscription is active / trialing / past due (Paddle retries the card), or a canceled one is still inside its paid period.
create or replace function public.my_premium() returns jsonb
language sql security definer stable set search_path = public as $$
  select case when public.is_admin() then jsonb_build_object('premium', true, 'plan', 'admin')
  else coalesce((
    select jsonb_build_object('premium', true, 'plan', e.plan, 'status', e.status, 'expires_at', e.expires_at)
    from public.entitlements e
    where e.user_id = auth.uid() and e.product = 'premium' and e.status <> 'revoked'
      and (e.status in ('active', 'trialing', 'past_due') or e.expires_at > now())
    order by (e.plan = 'lifetime') desc, e.expires_at desc nulls first limit 1),
    jsonb_build_object('premium', false)) end;
$$;
revoke execute on function public.my_premium() from public, anon;
grant execute on function public.my_premium() to authenticated;
