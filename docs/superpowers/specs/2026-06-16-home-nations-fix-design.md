# Home-nations nationality fix — design

**Date:** 2026-06-16
**Status:** approved design, pre-implementation
**Scope:** Correct the "United Kingdom" nationality bug — split it into England / Scotland / Wales / Northern Ireland — across the dataset and pipeline, plus the flag rendering. Pages, the Grid, chips, and the sitemap correct themselves automatically from the data. No page-template work.

## Problem

`public/clubs.json` tags **6,722 player-rows (1,298 distinct British players)** with nationality `"United Kingdom"`. Football has no UK national team; these are England, Scotland, Wales, or Northern Ireland players. Confirmed mislabels: Gary Speed (Wales), Gordon Strachan & Gary McAllister (Scotland), John McClelland (Northern Ireland), David Batty (England) — all collapsed into one bucket.

**Root cause:** `pipeline/ingest.mjs` `squadQuery` (line ~167) reads `wdt:P27` (*country of citizenship* = United Kingdom) instead of `wdt:P1532` (*country for sport* = the football nation).

**Blast radius (all live):** the `/nations` index lists a bogus "United Kingdom" with zero England/Scotland/Wales/NI; every British player chip and flag is wrong; and the daily **Grid** (nationality is a column axis) can never offer England/Scotland/Wales as a column, and any "United Kingdom" column is wrong-flavoured. Currently in the data: England 0, Scotland 0, Wales 0, Northern Ireland 0, United Kingdom 6,722.

## Goal

Every British player carries their correct football nation; `"United Kingdom"` drops to ~0 (residual below the 25-player page threshold). `/nations/england`, `/scotland`, `/wales`, `/northern-ireland` exist; the Grid offers them as columns; chips and flags read correctly. The pipeline resolves the sporting nation on all future crawls.

## How the surfaces correct themselves (no template work)

Verified during design:
- `nations()` in `src/lib/clubdata.ts` is purely data-driven (any nationality with ≥25 players gets a page, slug = `clubSlug(nation)`), and `src/app/sitemap.ts` reads from it. So fixing the data auto-creates `/nations/england` (~1,000 players), `/scotland`, `/wales`, and `/northern-ireland` (each comfortably over 25) and removes "United Kingdom" once it falls under 25.
- The Grid lib (`src/lib/grid.ts`) builds `nationOf` / `nationCount` from the same `ClubSeason[]` at runtime, so corrected data flows straight through to columns and validation.

The only code changes are: the backfill script, the ingest query, and the flag map.

## Components

### 1. Backfill resolver — `pipeline/fix-nationalities.mjs` (new, run-once, resumable)

The core. Resolves each British player's football nation and rewrites `public/clubs.json` without a re-crawl.

**Inputs:** the existing pipeline caches `pipeline/.cache/Q<club>.json`. Each is the raw SPARQL squad rows for a club, including `?player` (the Wikidata entity URI → QID), `?playerLabel`, and `?natLabel`.

**Steps:**
1. **Collect British QIDs.** Walk every `Q*.json` cache; for rows where `natLabel === "United Kingdom"`, record `{ qid, name }`. Dedupe by QID. (~1,298 expected.)
2. **Resolve P1532 in batches.** Query Wikidata SPARQL with `VALUES ?p { wd:Q… }` (≤100 QIDs/query) for `wdt:P1532` (*country for sport*) → QID → nation label. Take P1532's value as the player's nation; the expected outcomes are the four home nations (England Q21, Scotland Q22, Wales Q25, Northern Ireland Q26) plus occasionally Republic of Ireland (Q27) for NI-born players who chose Ireland. **Normalise** the resolved label to match existing dataset bucket names (e.g. "Republic of Ireland" → `"Ireland"`). If a player has multiple P1532 values, prefer a home nation; if the value is something implausible for these leagues, treat as unresolved (fallback ladder). Cache each batch to `pipeline/.cache/nat/` so re-runs are resumable and offline-friendly. Use `NODE_OPTIONS=--dns-result-order=ipv4first` per the known IPv6 flakiness.
3. **Fallback ladder for QIDs with no home-nation P1532:** (a) query `wdt:P19` (place of birth) → its country/`P17` → if England/Scotland/Wales/NI, use it; (b) otherwise leave the player as `"United Kingdom"`. **Never default-guess England.** A small hand-curated override map (`OVERRIDES: Record<name, nation>`) in the script handles any famous residual names found during validation.
4. **Build `name → nation`.** Key by exact `name` string from the cache rows. Record folded-name collisions (two distinct QIDs, same folded name, different nations); resolve a collision by the higher-sitelink player and **log every collision** for manual review (expected to be rare).
5. **Rewrite `public/clubs.json`.** For every player row with `nationality === "United Kingdom"`, look up `name → nation` and replace; rows with no resolution keep `"United Kingdom"`. Re-serialise with the same minified shape (no other field touched). Print a summary: resolved per nation, residual UK count, collisions, players changed.

**Edge cases:**
- **Curated squads:** `src/data/realClubs.ts` (bundled, ~hundreds of players) is separate from `clubs.json`. Grep it for `"United Kingdom"`; if present, fix those entries directly in the same pass (small, manual). If absent, no action.
- **Name in `clubs.json` but absent from caches:** falls through to "United Kingdom" (logged); the override map can cover notable ones.

### 2. Ingest fix — `pipeline/ingest.mjs`

Patch `squadQuery` so future crawls are correct:
```
OPTIONAL { ?player wdt:P1532 ?natSport. }
OPTIONAL { ?player wdt:P27 ?natCit. }
BIND(COALESCE(?natSport, ?natCit) AS ?nat)
```
`?natLabel` continues to resolve via the existing label service; `cleanNat()` unchanged. This does not retroactively change cached clubs (the backfill owns the existing data); it ensures correctness on any future re-ingest.

### 3. Flags — `src/lib/flags.ts`

`flagOf` builds a regional-indicator pair from a 2-letter ISO code, which cannot express subdivision flags. Add a `SPECIAL: Record<string,string>` checked before `ISO`:
- `England` → 🏴󠁧󠁢󠁥󠁮󠁧󠁿 (tag sequence GB-ENG), `Scotland` → 🏴󠁧󠁢󠁳󠁣󠁴󠁿 (GB-SCT), `Wales` → 🏴󠁧󠁢󠁷󠁬󠁳󠁿 (GB-WLS).
- `Northern Ireland` → `""` (no Unicode emoji exists; render no flag rather than a wrong one).
- Keep `"United Kingdom" → 🇬🇧` for any residual.
Remove the now-misleading `Wales: "GB"` / `England`(absent) handling so `SPECIAL` is the single source for these.

## Data flow

caches (QIDs) → P1532 batch resolve (+ P19 fallback) → `name → nation` → rewrite `clubs.json` → `nations()` / Grid / chips / sitemap read corrected data → deploy. Ingest patch only affects future crawls.

## Validation & testing

**Validation script / run output (must pass before commit):**
- `"United Kingdom"` rows drop from 6,722 to below 25 (ideally ~0).
- England / Scotland / Wales / Northern Ireland each present and ≥25 players.
- **Total player-row count unchanged** (no rows added or lost); only the `nationality` field of former-UK rows changed.
- Spot-checks: Speed→Wales, Strachan→Scotland, McAllister→Scotland, McClelland→Northern Ireland, Batty→England.
- Re-run `node pipeline/audit.mjs` (no new coverage holes) and the Grid solvability check (365/365 days still solvable, now possibly using home-nation columns).

**Unit tests:**
- `pipeline/fix-nationalities.test.mjs` (or co-located): the QID→nation mapping (accepts the four home nations, rejects others), the fallback ladder ordering, and the collision resolver, on small fixtures.
- `src/lib/flags.test.ts` (new or extend): `flagOf("England"/"Scotland"/"Wales")` return the three tag-sequence emoji; `flagOf("Northern Ireland")` returns `""`; existing nationalities unchanged.
- Existing `src/lib/grid.test.ts` stays green.

## File plan

- `pipeline/fix-nationalities.mjs` (new) — the backfill resolver + rewrite + summary.
- `pipeline/.cache/nat/` (new, gitignored like other caches) — P1532/P19 batch cache.
- `pipeline/ingest.mjs` (edit) — P1532-preferring `squadQuery`.
- `src/lib/flags.ts` (edit) — `SPECIAL` subdivision-flag map.
- `src/lib/flags.test.ts` (new) — flag assertions.
- `public/clubs.json` (regenerated by the script) — corrected nationalities.
- `src/data/realClubs.ts` (edit only if it contains `"United Kingdom"`).

## Non-goals

- No full re-crawl of the dataset (targeted backfill only).
- No new page templates (the data fix auto-populates the existing `/nations` template, Grid, sitemap).
- No localisation.
- The 24 `"—"` (unknown) rows are out of scope.
- No rating-model or Grid-logic changes.
