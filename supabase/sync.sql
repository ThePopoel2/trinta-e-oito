-- Device transfer codes: single-use, 15-minute snapshots for moving progress
-- between devices without accounts. Run once in the Supabase SQL Editor.

create table if not exists public.sync_codes (
  code text primary key check (char_length(code) = 9),
  payload jsonb not null check (pg_column_size(payload) < 1048576),
  created_at timestamptz not null default now()
);

alter table public.sync_codes enable row level security;

drop policy if exists "create transfer" on public.sync_codes;
create policy "create transfer" on public.sync_codes for insert with check (true);

-- expiry enforced server-side: expired codes are invisible
drop policy if exists "claim transfer" on public.sync_codes;
create policy "claim transfer" on public.sync_codes for select
  using (created_at > now() - interval '15 minutes');

-- claiming burns the code
drop policy if exists "burn transfer" on public.sync_codes;
create policy "burn transfer" on public.sync_codes for delete using (true);
