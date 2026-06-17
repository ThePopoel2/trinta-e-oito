# Rating overhaul v5 (model + extraction rebuild) — design

**Date:** 2026-06-17
**Status:** approved design, pre-implementation
**Scope:** Phase 1 of the rating overhaul — rebuild the rating MODEL and the per-season stat EXTRACTION on the existing free, ToS-clean sources (Wikipedia + Wikidata + football-data.co.uk + a curated UEFA league-strength table). No new external API. Phase 2 (API-Football enrichment for 2008–2026) is a separate later spec and is out of scope here.

## Why v5

v4 rates players from only **apps + goals** (assists/minutes/clean-sheets are almost always null), against **fixed benchmarks** with a hardcoded league nudge, and falls back to **fame (sitelinks)** for ~21%. Consequences: defenders/keepers/holding-mids are rated mostly on availability + team quality (not individual skill); a great defender on a weak team rates low; eras/leagues are scored on one yardstick; 152 stars are hand-anchored as a band-aid. v5 fixes the model and squeezes more real data from the same clean sources.

## Goal

Player-season OVR driven by **performance relative to the player's own league-season-position cohort**, minutes-aware, robust to small samples, calibrated to a hand-curated reference set, with fame demoted to a last-resort prior. Materially higher reference-set pass-rate than v4 (target ≥80% of an expanded ~250-checkpoint set) with a sane distribution (median ~70, p99 ~90).

## Components

### A. Richer extraction — `pipeline/lib/wikistats.mjs` (rewrite the parser)

Today the parser takes `nums[0]`=apps, `nums[1]`=goals from each season row — fragile and lossy. Rewrite to **map columns by header**:
- Detect the header row of the "Club career statistics" wikitable; identify the column indices for the **League** section's Apps, Goals, and (when present) Assists and Minutes. Wikipedia tables are grouped League / Cup / Continental / Total; we take the **League** group.
- Emit per season: `{ club, season, apps, goals, assists|null, minutes|null }`. Keep the rowspan'd-club handling.
- Robustness: when headers are ambiguous, fall back to the current positional heuristic (apps, goals) so coverage never regresses.

Wikidata mining stays as-is (`P1350` matches, `P1351` goals per stint) as the secondary tier. Net effect: more player-seasons carry assists and/or minutes, raising real-stat coverage above today's ~79%.

### B. The model — `pipeline/lib/rating.mjs` (rewrite)

The model becomes **cohort-relative**, which requires the distribution of output across all players, so rating is a **two-pass** operation. All functions are pure and unit-tested; the cohort tables are passed in (so tests supply synthetic cohorts).

**Cohorts.** `buildCohorts(seasons)` groups every rateable player-season by `{ league, season, posGroup }` (posGroup ∈ FWD, MID_ATT, MID, MID_DEF, DEF, GK) and stores, per bucket, the sorted array of a raw **output rate**:
- output rate = `(goals + assists) / per90` where per90 = `minutes/90` when minutes exist, else = `apps` (i.e. per-appearance). Keepers use clean-sheet rate; DEF use a small output rate plus team defense (below).
Buckets with too few members (< `MIN_COHORT`, e.g. 8) merge upward: same league+posGroup across an adjacent-season window, then league-agnostic posGroup, so every player gets a usable cohort.

**Per-season rating.** `rateSeason(input, cohorts)` returns `{ ovr, tier }`:
1. **Availability** `A` = `min(1, minutes/(leagueGames*90))` when minutes exist, else `min(1, apps/leagueGames)`.
2. **Performance percentile** `Praw` = the player's output rate's percentile within its cohort (0..1).
3. **Empirical-Bayes shrinkage** toward the cohort centre: `P = (n/(n+K))*Praw + (K/(n+K))*0.5`, where `n` = apps (sample size), `K` ≈ 6. A 3-appearance hot streak regresses to the middle; a full season barely shrinks.
4. **Position-specific quality** `perf`:
   - FWD / MID_ATT: `P` (output-led).
   - MID: blend `P` with availability (central mids under-measured without passing data).
   - MID_DEF / DEF: mostly `teamQuality` + availability + a small `P` bonus (individual defending isn't in free data — stated honestly).
   - GK: `P` is the percentile of the keeper's **clean-sheet rate** (player clean sheets / apps, else the team clean-sheet rate) within the GK cohort; `perf` blends that `P` with availability. (Clean-sheet rate is the GK "output rate" that feeds `buildCohorts`, so GK stays cohort-relative like every other position.)
5. **Team quality** `T` = blend of football-data.co.uk clean-sheet rate, goals-conceded (inverted), table position (as v4's `teamQuality`, retained).
6. **Blend** `Q = w.a*A + w.p*perf + w.t*T` using recalibrated `POS_WEIGHTS`.
7. **Base** `ovr = FLOOR + Q*RANGE`.
8. **Cross-league strength** via a curated UEFA-coefficient table (component C): `ovr += leagueStrengthAdj(league, year)` — replaces v4's hardcoded `LEAGUE_ADJ` ±1/±3.
9. **Age curve** `ovr += ageAdj(age)` (retain v4's peak-24–30 curve).
10. **No-stats fallback (`tier="fame"`)**: when a player-season has no apps/goals at all, `ovr` = a **low-ceiling** sitelink prior shrunk toward the positional cohort mean — never above the mid-80s unless an anchor lifts it. Fame can no longer mint a 90.
11. **Anchors**: the ~152 star peaks remain available as an optional calibration correction (lift an anchored *regular* toward their known peak), but are no longer the primary mechanism — they are a calibration aid evaluated against the reference set.

Output `att`/`def` are derived from `ovr` by position exactly as v4 (`deriveAttDef`), unchanged.

### C. Cross-league strength — `pipeline/lib/leagueStrength.mjs` (new)

A **curated static table** of relative league strength by `{ league, year-bucket }`, sourced from published **UEFA league/association coefficients** (factual, free; reflects e.g. Serie A's 1990s dominance vs the Premier League / La Liga peaks of the 2010s). J-League has no UEFA coefficient and gets a fixed lower strength. `leagueStrengthAdj(league, year)` returns a small OVR offset (roughly the −3..+1 range, but data-grounded and time-varying instead of constant). Documented with its source.

### D. Calibration & validation

- Expand `pipeline/lib/reference-set.mjs` from ~76 to **~250** hand-curated `{ name, season, lo, hi }` checkpoints spanning eras, leagues, and positions (stars, solid regulars, journeymen, fringe).
- Tune the named constants (`FLOOR`, `RANGE`, `K`, `POS_WEIGHTS`, the league-strength offsets, the fame ceiling) against the validation harness to maximise pass-rate while holding the distribution sane. Hand-tuning guided by `npm run validate:ratings`; automated parameter search is a non-goal.
- `pipeline/validate-ratings.mjs` (existing) reports pass/fail + distribution; target ≥80% pass and median ~70 / p99 ~90.

### E. Pipeline integration

Rating moves from per-player (inline in ingest) to a **post-build cohort pass**:
1. The build resolves each club-season's squad with **raw** per-season stats (apps/goals/assists/minutes/position/age/sitelinks/defense) — players carry raw stats, **not yet rated**.
2. After all club-seasons are assembled in memory, `buildCohorts()` runs once over every rateable player-season.
3. A final pass calls `rateSeason(input, cohorts)` for every player, assigns `rating.{ovr,att,def}`, and writes `public/clubs.json`.

This is a moderate `ingest.mjs` restructure (defer rating to the end); the crawl/caching is unchanged.

## Data flow

extraction (Wikipedia headers + Wikidata) → raw per-season stats on every player → `buildCohorts(all seasons)` → `rateSeason(player, cohorts)` per player → `rating.{ovr,att,def}` → `clubs.json` → validate against the ~250 reference set.

## Edge cases

- **Sparse cohort** → merge upward (league+pos adjacent seasons → league-agnostic pos) so a percentile always exists; shrinkage handles the residual noise.
- **Minutes absent** → availability and per90 fall back to apps (most pre-2010 seasons).
- **No stats at all** → fame prior with a low ceiling, shrunk to the positional mean.
- **Determinism** → cohorts are built from the full dataset each run; same inputs → same ratings (no randomness).

## Testing

- Unit (`pipeline/lib/rating.test.mjs`, `wikistats` parser tests): cohort percentile + shrinkage (a 3-app outlier regresses; a full season doesn't), position-specific `perf`, `leagueStrengthAdj`, the fame-ceiling fallback, and `deriveAttDef` unchanged. Header-mapped parser extracts league apps/goals/assists/minutes from representative wikitext fixtures and falls back gracefully on ambiguous headers.
- Integration: regenerate `clubs.json`, run `npm run validate:ratings` (≥80% of ~250, sane distribution), and `node pipeline/audit.mjs` (no new coverage holes). Spot-check a spread of named players across eras/positions.

## File plan

- `pipeline/lib/rating.mjs` (rewrite) — `buildCohorts`, `rateSeason(input, cohorts)`, sub-scores, `deriveAttDef` (kept).
- `pipeline/lib/rating.test.mjs` (rewrite/expand) — unit tests for the above.
- `pipeline/lib/wikistats.mjs` (edit) — header-mapped column extraction (+ tests).
- `pipeline/lib/leagueStrength.mjs` (new) — curated UEFA-coefficient table + `leagueStrengthAdj` (+ tests).
- `pipeline/lib/reference-set.mjs` (expand) — ~250 checkpoints.
- `pipeline/ingest.mjs` (edit) — defer rating to a post-build cohort pass.
- `public/clubs.json` (regenerated).

## Non-goals

- **Phase 2 (API-Football 2008–2026 enrichment)** — separate later spec.
- No scraped/ToS-tainted sources (Transfermarkt, FBref, Understat, BSD).
- No automated parameter-search/ML fitting (hand-tuning against the reference set).
- No new advanced stats (xG, defensive actions) — they don't exist free for most eras; DEF/GK limits are stated, not papered over.
- No UI/engine changes; the rating shape (`{ovr,att,def}`) is unchanged.
