-- Friends leagues: private mini-leaderboards joined by 6-character code.
-- Run this once in the Supabase SQL Editor (after schema.sql).

create table if not exists public.leagues (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) = 6),
  name text not null check (char_length(name) between 1 and 24),
  created_at timestamptz not null default now()
);

create table if not exists public.league_members (
  league_id uuid not null references public.leagues(id) on delete cascade,
  device_id text not null,
  player_name text not null check (char_length(player_name) between 1 and 24),
  joined_at timestamptz not null default now(),
  primary key (league_id, device_id)
);

alter table public.leagues enable row level security;
alter table public.league_members enable row level security;

drop policy if exists "read leagues" on public.leagues;
create policy "read leagues" on public.leagues for select using (true);

drop policy if exists "create league" on public.leagues;
create policy "create league" on public.leagues for insert with check (true);

drop policy if exists "read members" on public.league_members;
create policy "read members" on public.league_members for select using (true);

drop policy if exists "join league" on public.league_members;
create policy "join league" on public.league_members for insert with check (true);

-- no UPDATE policy on purpose: membership rows are write-once, so nobody can
-- rewrite another member's name (device ids are readable for standings).
drop policy if exists "rename self" on public.league_members;

create index if not exists league_members_device on public.league_members (device_id);
create index if not exists daily_results_device on public.daily_results (device_id, date_key);
