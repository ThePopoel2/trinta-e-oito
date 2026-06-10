# 38-0 (Trinta e Oito a Zero)

A free, browser, **names-only** club-football draft-and-sim game. A dice lands on a real historic club-season (big-5 leagues + J1, 1990–2026); you draft one real player from that squad into your formation; you fill an XI; then you play a 38-game season **match by match** against history's best — chasing **38 wins, 0 draws, 0 losses: PERFECT.**

Names and facts only. No photos, crests, kits, or logos. Ratings are original, computed from public open data (Wikidata/Wikipedia). Not affiliated with any club, league, or person.

## Modes
- **Daily (Liga do Dia)** — everyone gets the same date-seeded rolls and opponents; one attempt per day; streaks.
- **Free play** — unlimited drafts.
- **Career** — roguelike: survive season after season (title or unbeaten required) while three players churn out each year; escalating prestige.
- **Duel** — local head-to-head: both players get identical rolls + opponents; higher prestige wins.

## Run it
```bash
npm install
npm run dev    # http://localhost:3000
npm test       # engine + data unit tests (Vitest)
npm run lint
npm run build
```

## Architecture (short)
- `src/engine/` — pure TypeScript, framework-free: seeded RNG, Dixon-Coles match model, rating aggregation + chemistry, tactics, incremental season (`seasonRun.ts`), goal timelines, prestige. Fully unit-tested.
- `src/data/` — 32 hand-curated marquee squads (bundled) + ~4,000 open-data club-seasons served as a static asset (`public/clubs.json`), merged at runtime (curated wins).
- `pipeline/` — the Wikidata ingestion pipeline that builds `public/clubs.json` (resumable, cached). Re-run: `node pipeline/ingest.mjs`.
- `src/state/` — Zustand store + localStorage persistence (runs, stats, streaks, career).
- Cloud (optional): Supabase daily leaderboard — see `SUPABASE_SETUP.md`. The app is fully playable without it.

## Deploy (Vercel)
1. Push this repo to GitHub.
2. vercel.com → **Add New Project** → import the repo. Framework auto-detects Next.js; no special config needed (`public/clubs.json` ships as a static asset).
3. (Optional cloud leaderboard) add env vars `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel → Project Settings → Environment Variables.
4. Deploy. Done.

## Data & licensing
Squad/roster facts derive from **Wikidata/Wikipedia (CC BY-SA)**; ratings are **original computations** (fame proxy + league strength + age-at-season), not copied from any proprietary database. The reference PRD (legal posture: EU reference-database approach) lives in the repo root one level up.
