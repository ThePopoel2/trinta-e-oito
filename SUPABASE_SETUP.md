# Enabling the cloud daily leaderboard (optional)

The game is **local-first** and fully playable without any of this. Follow these steps only when you want a **global Liga do Dia leaderboard**.

## 1. Create a free Supabase project
- Go to https://supabase.com → New project. Pick a name + region, wait for it to provision.

## 2. Create the table
- Open the project → **SQL Editor** → paste the contents of [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
- This creates `daily_results` with read-by-all / write-your-own row-level security.

## 3. Wire the keys
- Project → **Settings → API**. Copy the **Project URL** and the **anon public** key.
- Copy `.env.local.example` to `.env.local` and fill them in:
  ```
  NEXT_PUBLIC_SUPABASE_URL=https://YOUR-REF.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
  ```
- Restart `npm run dev`. The `/daily` page now shows the global leaderboard and a "submit" button after you finish a daily run.

## What this scaffold does / doesn't do
- **Does:** anonymous, device-scoped daily submissions (one entry per device per day) + a top-50 board by prestige. Graceful no-op when keys are absent.
- **Doesn't yet (follow-ups):** real accounts (Supabase Auth), server-authoritative simulation (an Edge Function that recomputes the result from the public daily seed to reject forged scores), rate-limiting, and profanity/abuse filtering on names. The anonymous RLS policies above are intentionally permissive for a first cut — tighten them before any public launch.

Because the daily seed is public and the simulation is deterministic, an Edge Function can later **recompute and verify** every submitted result from `(date_key, submitted XI)` — that is the path to a trustless leaderboard.
