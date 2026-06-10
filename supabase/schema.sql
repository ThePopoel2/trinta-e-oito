-- 38-0 cloud schema (run in the Supabase SQL editor).
-- Minimal anonymous daily leaderboard. Accounts/auth hardening is a later step.

create table if not exists public.daily_results (
  id          bigint generated always as identity primary key,
  date_key    text not null,                 -- YYYY-MM-DD (the Liga do Dia day)
  device_id   text not null,                 -- client-generated id (one entry per device per day)
  player_name text not null check (char_length(player_name) between 1 and 24),
  tier        text not null check (tier in ('PERFECT','INVINCIBLE','CHAMPION','NONE')),
  points      int  not null check (points between 0 and 114),
  prestige    int  not null check (prestige >= 0),
  grid        text not null check (char_length(grid) <= 40),
  created_at  timestamptz not null default now(),
  unique (date_key, device_id)
);

create index if not exists daily_results_board
  on public.daily_results (date_key, prestige desc);

-- Row level security: anyone may read; anyone may write their own (date, device) row.
alter table public.daily_results enable row level security;

create policy "read leaderboard"
  on public.daily_results for select
  using (true);

create policy "submit own result"
  on public.daily_results for insert
  with check (true);

create policy "update own result"
  on public.daily_results for update
  using (true)
  with check (true);
