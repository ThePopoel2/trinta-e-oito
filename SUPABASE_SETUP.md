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

## Path to a trustless leaderboard (design, ready to implement on activation)

Because the daily seed is public and the simulation is deterministic, the server can **recompute every submitted result instead of trusting the client**. The pieces already exist in the codebase:

1. **What the client submits:** `date_key`, the XI as `(clubSeasonId, playerId)` pairs, the formation, and the per-round `tacticLog` (38 entries). No score is trusted from the client.
2. **What the Edge Function does:** loads `clubs.json` (deploy it to Supabase Storage or fetch from the site's CDN), rebuilds the XI's team strength via `teamStrengthFromDraft`, replays `createSeasonRun(dailySeed(date_key))` + 38 × `playRound(applyTactic(strength, tacticLog[i]))`, and computes tier/points/prestige itself. The engine in `src/engine/` is framework-free TypeScript and runs in Deno as-is.
3. **Validity checks:** every submitted player must exist in the claimed club-season; the roll sequence is also deterministic (`{dailySeed}:roll:{nonce}`), so the function can verify each drafted player was actually *offered* by some roll that day — making fabricated XIs detectable, not just fabricated scores.
4. **Auth upgrade:** swap `device_id` for Supabase **anonymous sign-in** (`supabase.auth.signInAnonymously()`), change `daily_results` RLS to `auth.uid() = user_id`, and let users later link an email without losing history.

These four steps turn the anonymous leaderboard into one where every row has been re-simulated server-side. Implement them when the project has keys; nothing in the client needs to change shape.
