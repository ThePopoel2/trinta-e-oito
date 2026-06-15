# Rating system overhaul (SATO) — design

**Date:** 2026-06-15
**Status:** approved design, pre-implementation
**Scope:** the `pipeline/` rating model and its data sources only. No game-code changes; the app consumes `public/clubs.json` unchanged.

## Problem

The current model rates players primarily by **fame**: the base OVR is `50 + 5.5·log2(sitelinks)` (Wikipedia language-edition count), then nudged by age-at-season, a per-club-stint apps/goals adjustment of at most ±12, and 152 hand-set anchors. Consequences:

- A famous player who barely featured in a season still rates high (the stint nudge is too small to dethrone fame).
- A strong but low-profile season rates low.
- Ratings are not genuinely season-by-season: the stat signal is per-club-stint (a spell that can span several seasons), not per-season.

Goal: a **season-authentic, performance-first** rating where a player's number reflects how good they actually were *that season*, with fame demoted to a last-resort fallback. Free data, legal posture intact (no ToS-violating scraping; CC BY-SA / official APIs / free downloads only).

## Data sources

1. **Wikipedia per-season career statistics (primary, new).** Each player already has a Wikidata QID and an English Wikipedia sitelink. Fetch the article wikitext via the official MediaWiki API and parse the "Club career statistics" table for per-season **league apps + goals**, **assists** where the table includes them, and **clean sheets** where the table is a goalkeeper table that includes that column. Legal: official API, CC BY-SA. Coverage: high for notable players, tails off for the obscure.

2. **football-data.co.uk team defensive stats (new, supporting).** Free CSVs for the big-5 leagues from 1993/94. Compute, per `(team, season)`: **clean sheets** and **goals conceded** from match results, attributed to the regular keeper / back line. Legal: free download for use. Coverage: big-5 only (no J-League), available from 1993/94 (needs only final scores). This is the player-level-clean-sheet fallback when the Wikipedia table lacks the column, and the defensive-quality signal for outfield defenders.

3. **Wikidata per-stint apps/goals (existing, fallback).** Already crawled (P54 + P1350/P1351). Used when a Wikipedia per-season row is missing but stint data exists.

4. **Fame / sitelinks (existing, last-resort fallback only).** Used to produce a prior **only** when a player has no per-season and no stint data, so they aren't flat-rated.

5. **Hand-set anchors (existing, demoted).** The 152 `STAR_PEAKS` become sanity rails, not drivers (see Model).

Explicitly **out** (covered, rejected): StatsBomb Open Data (player-level xG/tackles but only a few competitions; not comprehensive across 1990–2026; possible future enrichment). Paid APIs. Any scraping of FBref / Transfermarkt / Understat (ToS + EU database right).

## The model

For a player at `(club, season, position)`, compute three signals, each normalized 0..1:

- **Availability `A`** — `leagueApps / fullSeasonGames` (full season ≈ league size, default ~36). Regular starter (A ≥ 0.6) ≫ rotation (0.3–0.6) ≫ fringe (< 0.3).
- **Output `O`** — by position:
  - **FWD / MID:** `(goals + assists) / appearances`, benchmarked (FWD elite ≈ 0.8, MID elite ≈ 0.5). Where assists are absent (older tables), goals-primary.
  - **GK:** **clean-sheet rate** — player-level from the Wikipedia table where present, else the team's clean-sheet rate (football-data.co.uk) attributed to the keeper if they were the regular starter (availability ≥ ~0.6). A scoring/assisting outfield contribution for DEF is a small bonus only.
- **Team quality `T`** —
  - **DEF / GK:** primarily **defensive record** — clean-sheet rate and goals-conceded-per-game from football-data.co.uk (inverted, normalized), where covered; fall back to **final league position** (already stored) for J-League and pre-1993.
  - **FWD / MID:** final league position only (minor weight).

**Position weighting** combines them into a base 0..100:

| Pos | Availability | Output | Team quality |
|---|---|---|---|
| FWD | medium | high | low |
| MID | medium | medium | low–medium |
| DEF | high | low | high (defensive record) |
| GK | high | none | high (clean sheets) |

**Then apply, in order:**
1. **Age-at-season curve** — keep existing `ageAdj` (peak 24–30).
2. **League strength** — keep existing `LEAGUE_ADJ` (cross-league fairness; J1 discounted).
3. **Anchor rails** — if the player is a `STAR_PEAK`, clamp the result to `[peak − 22, peak]`. Anchors bound, they do not drive.
4. **Clamp + calibrate** to a target distribution: median ~70–72, regular top-flight starters 72–82, stars 85–92, all-time-peak seasons 93–97.

`deriveAttDef` (position → att/def split from OVR) is kept, with a minor GK refinement if needed.

## Fallback hierarchy (graceful degradation)

Each player-season rating records which tier produced it (for debugging/validation):

1. **`season`** — Wikipedia per-season row matched → full performance model.
2. **`stint`** — no per-season row, but Wikidata stint apps/goals exist → performance model with availability/output from the stint, team quality from final position.
3. **`fame`** — no stats at all → current sitelinks prior (fame survives only here).

## Validation harness (the acceptance gate)

`pipeline/validate-ratings.mjs` runs the model against a curated reference set of ~80 `(player, season, expected-OVR-range)` checkpoints spanning eras, positions, and quality tiers, e.g.:

- Thierry Henry, Arsenal 2003-04 → 90–95 (peak forward)
- Mohamed Salah, Chelsea 2014-15 → 76–82 (fringe stint)
- Fabio Cannavaro, 2005-06 → 88–93 (elite defender, no goals)
- Gianluigi Buffon, Juventus 2005-06 → 89–94 (elite keeper, clean-sheet test)
- A named squad journeyman → 58–66 (floor test)
- Lionel Messi, Barcelona 2011-12 → 95–97 (anchor ceiling)
- Plus J-League, Ligue 1, and 1990s entries to test coverage fallbacks.

It reports pass/fail per checkpoint plus distribution health (median, % ≥ 85, % ≤ 60, position-mix sanity). "SATO" = the reference set passes and the distribution is sane. This gates the overhaul and catches future regressions. Reuses/extends the existing `pipeline/check-ratings.mjs`.

## Signals we deliberately exclude, and why

- **Tackles, interceptions, successful dribbles, xG, pass completion** — not used. These are not a cost or legality problem; the data **does not exist** for most of our timespan. Per-player event stats were only collected from ~2017-18 onward (Opta/StatsBomb), and even then only via ToS-restricted scraping (FBref/Understat), a few open competitions (StatsBomb Open Data), or paid licenses — never free, legal, and comprehensive. For 1990–2016 there is no such data at any price; it was never recorded. EA/FIFA rate those eras by scout judgment for the same reason. We use only signals that were actually recorded across the era: apps, goals, assists, clean sheets, team defensive record, age, league.

## Honest limits (documented, surfaced on /methodology)

- No free player-level defensive/passing/xG data across all eras (see above) → outfield defenders are rated on availability + team defensive record (clean sheets / goals conceded) + age, coarser than forwards and keepers.
- football-data.co.uk is big-5 only and 1993+ → J-League and pre-1993 defenders/keepers use final-league-position quality only.
- Assists missing from many older tables → output is goals-primary pre-~2005.
- Per-season coverage tails off for obscure players → they fall back to stint, then fame.
- Big one-time Wikipedia + football-data crawl; cached, resumable, rate-gated.

## File plan (pipeline only)

- `pipeline/lib/wikistats.mjs` (new) — fetch + parse Wikipedia career-stats tables; cache.
- `pipeline/lib/defense.mjs` (new) — download + parse football-data.co.uk; team-season clean sheets / goals conceded; club-name mapping to our names.
- `pipeline/lib/rating.mjs` (rewrite) — the performance-first model, position weighting, fallback hierarchy; keep `ageAdj`, `LEAGUE_ADJ`, `deriveAttDef`.
- `pipeline/lib/stars.mjs` (keep) — anchors become rails.
- `pipeline/ingest.mjs` (edit) — wire in per-season + defensive data, record rating tier per player.
- `pipeline/validate-ratings.mjs` (new) — reference set + distribution report.
- Output: regenerated `public/clubs.json`; `/methodology` page copy updated to describe the new model.

## Non-goals

- No game-code or UI changes (the draft-UI redesign is a separate project, B).
- No paid data, no scraping of ToS-restricted sources.
- Not attempting literal EA/Opta parity; the aim is a large, honest step up from fame-driven ratings, validated by the harness.

## Rollout

Build in the pipeline → run the crawls (cached) → regenerate `clubs.json` → pass the validation harness → spot-check live → deploy the new data. The app needs no changes to consume it.
