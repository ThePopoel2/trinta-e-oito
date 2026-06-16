# Immaculate Grid daily — design

**Date:** 2026-06-15
**Status:** approved design, pre-implementation
**Scope:** a new third daily game ("the Grid") on a `/grid` page, plus a small data-index helper. Reuses the existing daily/share/RNG/storage patterns. No rating-pipeline or engine changes.

## Goal

Add the proven-viral Immaculate Grid format as 38-0's third daily game: a 3×3 grid where each cell is the intersection of a row club and a column criterion (club or nationality), filled by naming a player who satisfies both. Same grid worldwide each day, rarity-scored, with a shareable emoji-grid result. Differentiated from FBref's version by our 1990–2026 historical depth.

## The game

- **Grid:** 3 rows (always clubs) × 3 columns (clubs or nationalities). 9 cells, each the intersection (row club AND column criterion).
- **Play:** tap a cell → search a player → if they satisfy both axes and are unused, the cell fills. **9 guesses total** (every submission, correct or not, costs one). Each player usable once.
- **Daily:** one grid per day, identical for everyone, derived from the date key — `todayKey()` from `@/engine` plus a `createRng("grid:" + dateKey)` seeded RNG, the same date-seeding the other dailies use. One attempt per day, result persisted locally.

## Data & generation

**Data source:** the game reads the already-fetched, cached client dataset via `loadClubData()` from `@/data/clubs` — the same `ClubSeason[]` the draft/daily games use. This is the curated bundle plus the open-data `clubs.json` (~9 MB) that the app already fetches once and caches; the Grid adds **no new download**. (The server-only `@/lib/clubdata` helpers — `node:fs` — are NOT usable here; they're build-time only.)

Two precomputed indexes built once from that `ClubSeason[]` (memoized after first build):
- `playerClubs: Map<foldedName, Set<clubSlug>>` — every club a player appears in.
- `playerNation: Map<foldedName, nationality>`, `playerDisplay: Map<foldedName, displayName>`, and `playerRarity: Map<foldedName, number>` (best/lowest available rarity across the player's stints).

`clubSlug` reuses `@/lib/slug`. Folding reuses `@/lib/fold`. Nationality is `p.nationality` on the runtime player, guarded against empty/`"—"` exactly as `nations()` does.

**Note on `sl`:** Wikipedia sitelinks (`sl`) are present on open-data players at runtime but are NOT on the `SeedPlayer` TS type, so the grid lib reads them via a narrow cast (`p as SeedPlayer & { sl?: number }`) — the same pattern `decodePositions` already uses for `ps`/`r`. Curated bundled squads may lack `sl`; rarity must tolerate a missing value (see Scoring).

**Generation (deterministic, seeded by date):**
1. Candidate row clubs = clubs with a healthy player count (e.g. appear in ≥6 squad-seasons) so cells are solvable.
2. Candidate columns = the same club pool plus nationalities with ≥25 players in our data (the same threshold the server-side `nations()` uses, applied here over the client `ClubSeason[]` — not a call to that server-only function).
3. Using a seeded RNG (`createRng("grid:" + dateKey)`), pick 3 rows + 3 columns such that **every one of the 9 cells has ≥2 valid players** in our data. Reject and re-draw (bounded retries) until solvable; fall back to a known-good static grid if no solvable combo is found (should not happen with the thresholds).
4. A cell `(rowClub, col)` is solvable by player P iff P ∈ rowClub's players AND (col is a club: P ∈ col's players; col is a nation: P.nationality === col). A row club must differ from a column club for that cell (no trivial same-club cell).

**Validation at play time:** the same predicate, evaluated against the indexes for the typed player.

**Honest limit (shown on the page):** answers come from the 38-0 database (~25 kept players per squad-season), so it is a self-consistent "our universe" puzzle, not every real-world answer. Stated plainly under the grid.

## Scoring & rarity

- Filling a cell scores by **rarity of the player used**: rarer (fewer Wikipedia sitelinks `sl`) = higher. Map `sl` to a 1–99 "rarity" via a simple inverse curve (a superstar ≈ low points, a deep-cut ≈ high points), normalized so a typical correct answer is ~mid-range.
- **Missing-`sl` fallback:** when a player has no `sl` (curated squads, or open-data gaps), fall back to a rating-based proxy — higher `ovr` ⇒ more famous ⇒ lower rarity — so every valid answer still scores deterministically. The fallback is documented in the lib and unit-tested.
- **Total score** = sum of the filled cells' rarity points. Displayed alongside `cells filled /9`.
- No server needed (intrinsic rarity from the existing `sl` field). Crowd rarity ("% who picked this") is an explicit v2 non-goal (needs Supabase pick-aggregation).

## Input & validation

- Tap a cell → a search input with autocomplete from the player index (diacritic-folded substring match, same UX as the Record Book). Suggestions show name + a hint (top club).
- Selecting a player evaluates the predicate; on success the cell shows the player name + rarity points; on failure (wrong, or already used) it consumes a guess and shows a brief shake/"not a match".
- Guess counter visible; at 0 guesses or all 9 filled, the game ends.

## Share & growth

- Finish screen: the signature **emoji grid** (🟩 filled / ⬜ empty, 3×3) + `cells/9` + total rarity score, plus copy-to-clipboard and one-click 𝕏 post carrying `#38nil` and the `/grid` URL. Mirrors `openXShare` + the existing daily/puzzle share text.
- Result persisted per day in localStorage (mirrors `getPuzzleResult`/`getLiarResult`): `{ filled, score, grid }`.

## Where it lives & cross-linking

- New route `src/app/grid/page.tsx` (client), title "Daily Grid".
- Surfaced as the third daily: a prominent link/card from `/daily` (active + done screens), and reciprocal cross-links from `/puzzle` and `/liar`. Also linked from `/play` (the all-modes hub).
- **Top nav:** add a "Grid" entry to `NavLinks` (the desktop nav has room).
- **Bottom nav (mobile):** the tab bar is a fixed 5-column grid and is already full (Daily/Play/Puzzle/Friends/Stats). Do **not** add a 6th tab. Grid is reachable on mobile via the `/daily` card and the `/puzzle` cross-link, both of which already appear there. (A future "Games hub" tab is a possible later consolidation — out of scope here.)
- Added to `sitemap.ts` (priority 0.9, like the other dailies) and `llms.txt`.

## File plan

- `src/lib/grid.ts` (new) — pure: builds the player/club/nation indexes from a `ClubSeason[]`, the seeded grid generator with solvability check, the cell predicate, and the rarity-points function. Unit-tested.
- `src/lib/grid.test.ts` (new) — generation always solvable, predicate correctness, rarity ordering.
- `src/app/grid/page.tsx` (new) — the client game UI (grid, cell search, guesses, finish + share).
- `src/state/storage.ts` (edit) — add `getGridResult`/`saveGridResult` mirroring puzzle/liar.
- `src/components/NavLinks.tsx` (edit) — add a "Grid" entry; i18n key `nav.grid`. (BottomNav unchanged — see "Where it lives".)
- `src/lib/i18n.ts` (edit) — `nav.grid` (and any new game copy) in the 5 locales.
- `src/app/daily/page.tsx`, `src/app/puzzle/page.tsx`, `src/app/liar/page.tsx` (edit) — cross-link.
- `src/app/sitemap.ts`, `public/llms.txt` (edit).

## Non-goals

- No crowd-sourced rarity (v2, needs server).
- No grid archive / past-day replay (possible later).
- No rating-pipeline or match-engine changes.
- No new data crawl — strictly over the existing `clubs.json`.

## Testing

- Unit (`grid.test.ts`): the daily generator returns a solvable grid for a range of date keys; the cell predicate accepts a known valid player and rejects an invalid one; rarity points rank an obscure player above a superstar.
- Manual: play a daily, fill cells, exhaust guesses, share; confirm determinism (same grid for the same date across reloads) and the honest-limit copy.
