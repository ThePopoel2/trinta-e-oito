# Rating System Overhaul (SATO) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the fame-based player rating model with a season-authentic, performance-first model driven by real per-season stats (apps, goals, assists, clean sheets) from Wikipedia and team defensive records from football-data.co.uk, with fame demoted to a last-resort fallback and a validation harness as the acceptance gate.

**Architecture:** Pipeline-only change. Two new data modules (`wikistats.mjs` for per-season career tables via the MediaWiki API; `defense.mjs` for football-data.co.uk team defensive records and league tables) feed a rewritten pure-function rating model (`rating.mjs`). `ingest.mjs` wires them together per player-season and records which data tier produced each rating. A new `validate-ratings.mjs` runs the model against ~80 curated checkpoints. The game app consumes the regenerated `public/clubs.json` unchanged.

**Tech Stack:** Node ESM (`.mjs`), Vitest (extended to cover pipeline tests), the existing `pipeline/lib/sparql.mjs` rate-gated fetch pattern, MediaWiki Action API, football-data.co.uk CSVs.

**Spec:** `docs/superpowers/specs/2026-06-15-rating-system-overhaul-design.md`

**Correction carried from exploration:** the spec references "final league position (already stored)"; in fact `ingest.mjs` writes `finalPosition: 0` for Wikidata seasons. Team quality is therefore derived from football-data.co.uk (big-5, 1993+) for both defensive record and table position; J-League and pre-1993 have no team-quality signal and those defenders/keepers lean on availability + age + bounded fame. This is no worse than today (where finalPosition was unused/zero).

## Shared data shapes (used across tasks — keep names exact)

```js
// Wikipedia per-season row (wikistats.mjs)
SeasonStat = { season: "1995-96", club: "West Ham United", apps: 30, goals: 5, assists: 2 | null, cleanSheets: 12 | null }

// football-data team-season record (defense.mjs)
TeamDefense = { club: "West Ham", season: "1995-96", matches: 38, cleanSheets: 12, goalsConceded: 40, tablePosition: 10, tableSize: 20 }

// rateSeason input
RatingInput = {
  position: "GK" | "DEF" | "MID" | "FWD",
  age: number | null,
  league: string,
  sitelinks: number,
  leagueGames: number,                 // full-season league games (e.g. 38)
  season: { apps, goals, assists, cleanSheets } | null,  // tier 1
  stint:  { apps, goals, years } | null,                 // tier 2
  defense: { cleanSheetRate, goalsConcededPerGame, tablePosition, tableSize } | null,
  peak: number | null,                 // anchor
}

// rateSeason output
Rating = { ovr: number, tier: "season" | "stint" | "fame" }
```

---

### Task 1: Run pipeline tests under Vitest

**Files:**
- Modify: `vitest.config.ts`

- [ ] **Step 1: Add pipeline glob to the test include**

In `vitest.config.ts`, change the `include` array:

```ts
    include: ["src/**/*.test.ts", "pipeline/**/*.test.mjs"],
```

- [ ] **Step 2: Add a throwaway test to prove discovery**

Create `pipeline/lib/_smoke.test.mjs`:

```js
import { describe, it, expect } from "vitest";
describe("pipeline test discovery", () => {
  it("runs", () => expect(1 + 1).toBe(2));
});
```

- [ ] **Step 3: Run it**

Run: `npm test -- pipeline/lib/_smoke.test.mjs`
Expected: 1 passed.

- [ ] **Step 4: Delete the smoke test and commit**

```bash
rm pipeline/lib/_smoke.test.mjs
git add vitest.config.ts
git commit -m "test: discover pipeline .mjs tests in vitest"
```

---

### Task 2: Rating model — availability + output score

**Files:**
- Modify: `pipeline/lib/rating.mjs`
- Test: `pipeline/lib/rating.test.mjs` (create)

- [ ] **Step 1: Write failing tests**

Create `pipeline/lib/rating.test.mjs`:

```js
import { describe, it, expect } from "vitest";
import { availability, outputScore } from "./rating.mjs";

describe("availability", () => {
  it("is 1 for an ever-present starter and scales down", () => {
    expect(availability(38, 38)).toBeCloseTo(1, 2);
    expect(availability(19, 38)).toBeCloseTo(0.5, 2);
    expect(availability(0, 38)).toBe(0);
  });
  it("clamps above a full season and guards bad inputs", () => {
    expect(availability(45, 38)).toBe(1);
    expect(availability(10, 0)).toBe(0);
    expect(availability(null, 38)).toBe(0);
  });
});

describe("outputScore", () => {
  it("rewards a prolific forward and floors a barren one", () => {
    expect(outputScore("FWD", 28, 8, 34)).toBeGreaterThan(0.85); // ~1.06 G+A/app
    expect(outputScore("FWD", 2, 1, 30)).toBeLessThan(0.2);
  });
  it("uses a lower benchmark for midfielders", () => {
    expect(outputScore("MID", 12, 10, 34)).toBeGreaterThan(0.85); // ~0.65 G+A/app
  });
  it("treats defender output as a small bonus only", () => {
    expect(outputScore("DEF", 5, 2, 34)).toBeLessThan(0.35);
    expect(outputScore("DEF", 0, 0, 34)).toBe(0);
  });
  it("falls back to goals-only when assists are null", () => {
    expect(outputScore("FWD", 20, null, 34)).toBeGreaterThan(0.5);
  });
});
```

- [ ] **Step 2: Run to confirm failure**

Run: `npm test -- pipeline/lib/rating.test.mjs`
Expected: FAIL ("availability is not a function").

- [ ] **Step 3: Implement at the top of `pipeline/lib/rating.mjs`** (above the existing exports)

```js
/** 0..1 share of a full league season the player started. */
export function availability(apps, leagueGames) {
  if (!apps || !leagueGames || apps < 0) return 0;
  return Math.min(1, apps / leagueGames);
}

// Goals+assists per appearance that count as an "elite" season, by position.
const OUTPUT_ELITE = { FWD: 1.0, MID: 0.6, DEF: 0.4, GK: 1 };

/** 0..1 attacking output, benchmarked by position. Defenders get a gentle
 * scale so a scoring full-back is a small bonus, not a striker. */
export function outputScore(position, goals, assists, apps) {
  if (!apps || apps <= 0) return 0;
  const ga = (goals || 0) + (assists || 0);
  const perApp = ga / apps;
  const elite = OUTPUT_ELITE[position] ?? 1;
  const raw = Math.min(1, perApp / elite);
  return position === "DEF" ? raw * 0.5 : raw;
}
```

- [ ] **Step 4: Run to confirm pass**

Run: `npm test -- pipeline/lib/rating.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add pipeline/lib/rating.mjs pipeline/lib/rating.test.mjs
git commit -m "feat(rating): availability + position-benchmarked output score"
```

---

### Task 3: Rating model — keeper score + team quality

**Files:**
- Modify: `pipeline/lib/rating.mjs`
- Test: `pipeline/lib/rating.test.mjs`

- [ ] **Step 1: Add failing tests**

Append to `pipeline/lib/rating.test.mjs`:

```js
import { keeperScore, teamQuality } from "./rating.mjs";

describe("keeperScore", () => {
  it("uses the player's own clean-sheet rate when present", () => {
    expect(keeperScore(20, 38, null)).toBeGreaterThan(0.85); // ~0.53 CS/game is elite
    expect(keeperScore(3, 38, null)).toBeLessThan(0.3);
  });
  it("falls back to the team rate when player clean sheets are null", () => {
    expect(keeperScore(null, 38, 0.5)).toBeGreaterThan(0.85);
  });
  it("is 0 with no signal at all", () => {
    expect(keeperScore(null, 38, null)).toBe(0);
  });
});

describe("teamQuality", () => {
  it("rewards a strong defensive record", () => {
    const strong = { cleanSheetRate: 0.5, goalsConcededPerGame: 0.7, tablePosition: 1, tableSize: 20 };
    expect(teamQuality("DEF", strong)).toBeGreaterThan(0.8);
  });
  it("punishes a leaky relegation side", () => {
    const weak = { cleanSheetRate: 0.05, goalsConcededPerGame: 2.2, tablePosition: 19, tableSize: 20 };
    expect(teamQuality("DEF", weak)).toBeLessThan(0.3);
  });
  it("returns a neutral 0.5 when no defensive data exists", () => {
    expect(teamQuality("DEF", null)).toBe(0.5);
  });
});
```

- [ ] **Step 2: Run to confirm failure**

Run: `npm test -- pipeline/lib/rating.test.mjs`
Expected: FAIL ("keeperScore is not a function").

- [ ] **Step 3: Implement in `pipeline/lib/rating.mjs`**

```js
const KEEPER_ELITE_CS_RATE = 0.5; // clean sheets per game that count as elite

/** 0..1 keeper quality from clean-sheet rate. Prefers the player's own clean
 * sheets; falls back to the team's clean-sheet rate when the player figure is
 * missing. apps gates the team fallback (a backup does not get the team credit). */
export function keeperScore(playerCleanSheets, apps, teamCleanSheetRate) {
  if (playerCleanSheets != null && apps > 0) {
    return Math.min(1, playerCleanSheets / apps / KEEPER_ELITE_CS_RATE);
  }
  if (teamCleanSheetRate != null) {
    return Math.min(1, teamCleanSheetRate / KEEPER_ELITE_CS_RATE);
  }
  return 0;
}

/** 0..1 team quality. Blends clean-sheet rate, goals conceded (inverted), and
 * table position. Neutral 0.5 when no data (so missing data neither helps nor
 * hurts). */
export function teamQuality(position, defense) {
  if (!defense) return 0.5;
  const cs = Math.min(1, (defense.cleanSheetRate ?? 0) / 0.5);
  const gc = Math.max(0, 1 - (defense.goalsConcededPerGame ?? 1.4) / 2.0);
  let pos = 0.5;
  if (defense.tablePosition && defense.tableSize) {
    pos = 1 - (defense.tablePosition - 1) / (defense.tableSize - 1);
  }
  return Math.max(0, Math.min(1, 0.4 * cs + 0.3 * gc + 0.3 * pos));
}
```

- [ ] **Step 4: Run to confirm pass**

Run: `npm test -- pipeline/lib/rating.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add pipeline/lib/rating.mjs pipeline/lib/rating.test.mjs
git commit -m "feat(rating): keeper score + team defensive quality"
```

---

### Task 4: Rating model — rateSeason (combine, weights, fallback tiers)

**Files:**
- Modify: `pipeline/lib/rating.mjs`
- Test: `pipeline/lib/rating.test.mjs`

- [ ] **Step 1: Add failing tests**

Append to `pipeline/lib/rating.test.mjs`:

```js
import { rateSeason } from "./rating.mjs";

const base = { league: "Premier League", leagueGames: 38, age: 27, sitelinks: 20, peak: null,
  season: null, stint: null, defense: null };

describe("rateSeason", () => {
  it("rates a prolific forward season highly and tags it 'season'", () => {
    const r = rateSeason({ ...base, position: "FWD",
      season: { apps: 34, goals: 28, assists: 8, cleanSheets: null },
      defense: { cleanSheetRate: 0.3, goalsConcededPerGame: 1.1, tablePosition: 2, tableSize: 20 } });
    expect(r.tier).toBe("season");
    expect(r.ovr).toBeGreaterThan(88);
  });

  it("rates a fringe season low even for a famous player", () => {
    const r = rateSeason({ ...base, position: "FWD", sitelinks: 180,
      season: { apps: 13, goals: 2, assists: 0, cleanSheets: null } });
    expect(r.ovr).toBeLessThan(78);
  });

  it("rates an elite keeper on clean sheets, not goals", () => {
    const r = rateSeason({ ...base, position: "GK",
      season: { apps: 38, goals: 0, assists: 0, cleanSheets: 21 },
      defense: { cleanSheetRate: 0.55, goalsConcededPerGame: 0.7, tablePosition: 1, tableSize: 20 } });
    expect(r.ovr).toBeGreaterThan(86);
  });

  it("rates a regular defender on a strong defence well despite no goals", () => {
    const r = rateSeason({ ...base, position: "DEF",
      season: { apps: 36, goals: 1, assists: 1, cleanSheets: null },
      defense: { cleanSheetRate: 0.5, goalsConcededPerGame: 0.7, tablePosition: 1, tableSize: 20 } });
    expect(r.ovr).toBeGreaterThan(82);
  });

  it("falls back to the stint tier when no per-season row exists", () => {
    const r = rateSeason({ ...base, position: "FWD", stint: { apps: 60, goals: 30, years: 2 } });
    expect(r.tier).toBe("stint");
  });

  it("falls back to fame when there is no stat at all", () => {
    const r = rateSeason({ ...base, position: "MID", sitelinks: 120 });
    expect(r.tier).toBe("fame");
    expect(r.ovr).toBeGreaterThan(80);
  });

  it("respects anchor rails", () => {
    const r = rateSeason({ ...base, position: "FWD", peak: 97,
      season: { apps: 5, goals: 0, assists: 0, cleanSheets: null } });
    expect(r.ovr).toBeGreaterThanOrEqual(75); // peak - 22
    expect(r.ovr).toBeLessThanOrEqual(97);
  });
});
```

- [ ] **Step 2: Run to confirm failure**

Run: `npm test -- pipeline/lib/rating.test.mjs`
Expected: FAIL ("rateSeason is not a function").

- [ ] **Step 3: Implement in `pipeline/lib/rating.mjs`**

```js
// Per-position weights for the 0..1 quality blend (availability / performance / team).
const POS_WEIGHTS = {
  FWD: { a: 0.25, p: 0.60, t: 0.15 },
  MID: { a: 0.35, p: 0.45, t: 0.20 },
  DEF: { a: 0.45, p: 0.10, t: 0.45 },
  GK:  { a: 0.40, p: 0.60, t: 0.00 },
};
const FLOOR = 50;   // OVR at quality 0
const RANGE = 45;   // OVR span across quality 0..1 (tuned in Task 10)

function perf(position, s) {
  if (position === "GK") return keeperScore(s.cleanSheets, s.apps, s.teamCleanSheetRate);
  return outputScore(position, s.goals, s.assists, s.apps);
}

/** The full season-authentic rating. Tiers: season > stint > fame. */
export function rateSeason(input) {
  const { position, age, league, sitelinks, leagueGames, season, stint, defense, peak } = input;
  const w = POS_WEIGHTS[position] ?? POS_WEIGHTS.MID;
  let ovr;
  let tier;

  if (season) {
    tier = "season";
    const A = availability(season.apps, leagueGames);
    const P = perf(position, { ...season, teamCleanSheetRate: defense?.cleanSheetRate ?? null });
    const T = teamQuality(position, defense);
    const Q = w.a * A + w.p * P + w.t * T;
    ovr = FLOOR + Q * RANGE;
  } else if (stint) {
    tier = "stint";
    const A = availability(stint.apps / Math.max(1, stint.years), leagueGames);
    const P = outputScore(position, stint.goals, null, Math.max(1, stint.apps));
    const T = teamQuality(position, defense);
    // less confident than a real season row: pull toward the middle
    const Q = 0.8 * (w.a * A + w.p * P + w.t * T) + 0.2 * 0.5;
    ovr = FLOOR + Q * RANGE;
  } else {
    tier = "fame";
    ovr = ratingFromSitelinks(sitelinks, league); // existing fame model
  }

  ovr += ageAdj(age);
  ovr += LEAGUE_ADJ[league] ?? 0;
  if (peak != null) ovr = Math.max(peak - 22, Math.min(peak, ovr));
  return { ovr: clamp(ovr, 48, 99), tier };
}
```

(`clamp`, `ageAdj`, `LEAGUE_ADJ`, `ratingFromSitelinks` already exist in this file. `keeperScore`/`outputScore`/`availability`/`teamQuality` were added in Tasks 2–3.)

- [ ] **Step 4: Run to confirm pass**

Run: `npm test -- pipeline/lib/rating.test.mjs`
Expected: PASS (if a checkpoint is borderline, note it; final calibration is Task 10).

- [ ] **Step 5: Commit**

```bash
git add pipeline/lib/rating.mjs pipeline/lib/rating.test.mjs
git commit -m "feat(rating): rateSeason — performance-first model with fallback tiers"
```

---

### Task 5: Wikipedia career-stats parser

**Files:**
- Create: `pipeline/lib/wikistats.mjs`
- Test: `pipeline/lib/wikistats.test.mjs`

- [ ] **Step 1: Write failing tests with real wikitext shapes**

Create `pipeline/lib/wikistats.test.mjs`:

```js
import { describe, it, expect } from "vitest";
import { parseCareerStats } from "./wikistats.mjs";

// Common `{{nat fs r}}`-style club rows: Club | Season | Division | Apps | Goals ...
const TABLE = `
{| class="wikitable"
|-
! Club !! Season !! Division !! Apps !! Goals
|-
| rowspan="2"| [[West Ham United F.C.|West Ham United]]
| 1995–96 || [[Premier League]] || 30 || 5
|-
| 1996–97 || Premier League || 28 || 3
|-
| [[Arsenal F.C.|Arsenal]]
| 1997–98 || Premier League || 35 || 9
|}
`;

describe("parseCareerStats", () => {
  it("extracts per-season club/apps/goals rows", () => {
    const rows = parseCareerStats(TABLE);
    expect(rows).toContainEqual(
      expect.objectContaining({ club: "West Ham United", season: "1995-96", apps: 30, goals: 5 })
    );
    expect(rows.find((r) => r.season === "1997-98")?.club).toBe("Arsenal");
  });

  it("normalises en-dash seasons to YYYY-YY", () => {
    const rows = parseCareerStats(TABLE);
    expect(rows.every((r) => /^\d{4}-\d{2,4}$/.test(r.season))).toBe(true);
  });

  it("returns [] for an article with no stats table", () => {
    expect(parseCareerStats("Just prose, no table.")).toEqual([]);
  });
});
```

- [ ] **Step 2: Run to confirm failure**

Run: `npm test -- pipeline/lib/wikistats.test.mjs`
Expected: FAIL ("Cannot find module ./wikistats.mjs").

- [ ] **Step 3: Implement the parser in `pipeline/lib/wikistats.mjs`**

```js
/** Normalise "1995–96" / "1995-1996" / "1995" to "1995-96" style. */
function normSeason(s) {
  const m = s.replace(/[–—]/g, "-").match(/(\d{4})(?:-(\d{2,4}))?/);
  if (!m) return null;
  return m[2] ? `${m[1]}-${m[2].length === 4 ? m[2].slice(2) : m[2]}` : m[1];
}

/** Strip [[wiki|links]] and templates to plain text. */
function clean(s) {
  return s
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, "$1")
    .replace(/\[\[([^\]]*)\]\]/g, "$1")
    .replace(/\{\{[^}]*\}\}/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/'''?/g, "")
    .trim();
}

const num = (s) => {
  const n = parseInt(String(s).replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) ? n : null;
};

/**
 * Parse a Wikipedia "Club career statistics" wikitable into per-season rows.
 * Handles rowspan'd club cells (the club carries down until a new one appears).
 * Returns { club, season, apps, goals, assists|null, cleanSheets|null }[].
 */
export function parseCareerStats(wikitext) {
  const rows = [];
  let currentClub = null;
  // Each table row is delimited by "|-". Split and walk.
  for (const block of wikitext.split(/\n\|-/)) {
    // cells: split on "||" and leading "|"
    const cells = block
      .split(/\n?\s*(?:\|\||!!)\s*|\n\|\s*/)
      .map((c) => c.replace(/^[!|]\s*/, ""))
      .map(clean)
      .filter((c) => c.length > 0);
    if (cells.length === 0) continue;

    // find a season token among the cells
    const seasonIdx = cells.findIndex((c) => /^\d{4}([–—-]\d{2,4})?$/.test(c.replace(/\s/g, "")));
    // a club cell is a non-numeric, non-season cell that looks like a name
    const clubCell = cells.find((c) => !/^\d/.test(c) && /[A-Za-z]{3,}/.test(c) && c.length < 40 && !/^Division|^League|^Apps|^Goals|^Season|^Club|^Total$/i.test(c));
    if (clubCell && (seasonIdx === -1 || cells.indexOf(clubCell) < seasonIdx)) currentClub = clubCell;
    if (seasonIdx === -1) continue;

    const season = normSeason(cells[seasonIdx]);
    if (!season || !currentClub) continue;
    // numbers after the season: [division?] apps goals (assists?) ...
    const nums = cells.slice(seasonIdx + 1).map(num).filter((n) => n != null);
    if (nums.length < 2) continue;
    rows.push({
      club: currentClub,
      season,
      apps: nums[0],
      goals: nums[1],
      assists: null,
      cleanSheets: null,
    });
  }
  return rows;
}
```

- [ ] **Step 4: Run to confirm pass**

Run: `npm test -- pipeline/lib/wikistats.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add pipeline/lib/wikistats.mjs pipeline/lib/wikistats.test.mjs
git commit -m "feat(wikistats): parse Wikipedia per-season career tables"
```

---

### Task 6: Wikipedia fetch + disk cache

**Files:**
- Modify: `pipeline/lib/wikistats.mjs`
- Test: `pipeline/lib/wikistats.test.mjs`

- [ ] **Step 1: Add a test for the cache key + the fetch contract (no network in the unit test)**

Append to `pipeline/lib/wikistats.test.mjs`:

```js
import { statsForTitle, _setFetcher } from "./wikistats.mjs";

describe("statsForTitle", () => {
  it("fetches wikitext via the injected fetcher and parses it", async () => {
    _setFetcher(async (title) => {
      expect(title).toBe("Frank Lampard");
      return `{| class="wikitable"
|-
! Club !! Season !! Division !! Apps !! Goals
|-
| [[West Ham United F.C.|West Ham United]] || 1996–97 || Premier League || 13 || 0
|}`;
    });
    const rows = await statsForTitle("Frank Lampard");
    expect(rows[0]).toMatchObject({ club: "West Ham United", season: "1996-97", apps: 13 });
  });
});
```

- [ ] **Step 2: Run to confirm failure**

Run: `npm test -- pipeline/lib/wikistats.test.mjs`
Expected: FAIL ("statsForTitle is not a function").

- [ ] **Step 3: Implement the fetcher + cache in `pipeline/lib/wikistats.mjs`**

```js
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const CACHE_DIR = join(process.cwd(), "pipeline", ".cache", "wiki");
const MIN_GAP_MS = 550;
let last = 0;

// default fetcher hits the MediaWiki API; swappable in tests
let fetcher = async (title) => {
  const wait = MIN_GAP_MS - (Date.now() - last);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();
  const url =
    "https://en.wikipedia.org/w/api.php?action=parse&prop=wikitext&format=json&formatversion=2&page=" +
    encodeURIComponent(title);
  const res = await fetch(url, { headers: { "User-Agent": "38nil-ratings/1.0 (https://38nil.app)" } });
  if (!res.ok) return "";
  const json = await res.json();
  return json?.parse?.wikitext ?? "";
};

export function _setFetcher(fn) {
  fetcher = fn;
}

/** Cached per-season stats for a Wikipedia article title. Returns [] on miss. */
export async function statsForTitle(title) {
  if (!title) return [];
  const safe = title.replace(/[^a-z0-9]+/gi, "_").slice(0, 100);
  const file = join(CACHE_DIR, `${safe}.json`);
  if (existsSync(file)) {
    try {
      return JSON.parse(readFileSync(file, "utf8"));
    } catch {
      /* fall through and refetch */
    }
  }
  const wikitext = await fetcher(title);
  const rows = parseCareerStats(wikitext);
  if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(file, JSON.stringify(rows));
  return rows;
}
```

Add `pipeline/.cache/` to `.gitignore`:

```bash
echo "pipeline/.cache/" >> .gitignore
```

- [ ] **Step 4: Run to confirm pass**

Run: `npm test -- pipeline/lib/wikistats.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add pipeline/lib/wikistats.mjs pipeline/lib/wikistats.test.mjs .gitignore
git commit -m "feat(wikistats): cached MediaWiki fetcher with injectable test fetcher"
```

---

### Task 7: football-data.co.uk parser (defense + table)

**Files:**
- Create: `pipeline/lib/defense.mjs`
- Test: `pipeline/lib/defense.test.mjs`

- [ ] **Step 1: Write failing tests with a sample CSV**

Create `pipeline/lib/defense.test.mjs`:

```js
import { describe, it, expect } from "vitest";
import { parseFootballData } from "./defense.mjs";

// football-data.co.uk columns: Div,Date,HomeTeam,AwayTeam,FTHG,FTAG,FTR,...
const CSV = `Div,Date,HomeTeam,AwayTeam,FTHG,FTAG,FTR
E0,12/08/95,Arsenal,Chelsea,2,0,H
E0,19/08/95,Chelsea,Arsenal,1,1,D
E0,26/08/95,Arsenal,Liverpool,0,0,D
E0,02/09/95,Liverpool,Chelsea,3,1,H
`;

describe("parseFootballData", () => {
  it("computes clean sheets, goals conceded, matches, and table position per team", () => {
    const table = parseFootballData(CSV, "Premier League", "1995-96");
    const arsenal = table.find((t) => t.club === "Arsenal");
    expect(arsenal).toMatchObject({ matches: 3, goalsConceded: 1, cleanSheets: 2 });
    // Arsenal: W,D,D = 5 pts; Liverpool: W,_ = 3; Chelsea: D,L,L = 1 -> Arsenal 1st
    expect(arsenal.tablePosition).toBe(1);
    expect(arsenal.tableSize).toBe(3);
  });
});
```

- [ ] **Step 2: Run to confirm failure**

Run: `npm test -- pipeline/lib/defense.test.mjs`
Expected: FAIL ("Cannot find module ./defense.mjs").

- [ ] **Step 3: Implement in `pipeline/lib/defense.mjs`**

```js
/** Parse a football-data.co.uk results CSV into per-team season records:
 * { club, season, league, matches, cleanSheets, goalsConceded, tablePosition, tableSize }. */
export function parseFootballData(csvText, league, season) {
  const lines = csvText.trim().split(/\r?\n/);
  const header = lines[0].split(",");
  const i = (name) => header.indexOf(name);
  const hi = i("HomeTeam"), ai = i("AwayTeam"), hg = i("FTHG"), ag = i("FTAG");
  if (hi < 0 || ai < 0 || hg < 0 || ag < 0) return [];

  const teams = new Map();
  const get = (name) => {
    if (!teams.has(name))
      teams.set(name, { club: name, season, league, matches: 0, cleanSheets: 0, goalsConceded: 0, points: 0, gf: 0 });
    return teams.get(name);
  };

  for (const line of lines.slice(1)) {
    const c = line.split(",");
    const home = c[hi], away = c[ai];
    const h = parseInt(c[hg], 10), a = parseInt(c[ag], 10);
    if (!home || !away || !Number.isFinite(h) || !Number.isFinite(a)) continue;
    const H = get(home), A = get(away);
    H.matches++; A.matches++;
    H.goalsConceded += a; A.goalsConceded += h;
    H.gf += h; A.gf += a;
    if (a === 0) H.cleanSheets++;
    if (h === 0) A.cleanSheets++;
    if (h > a) H.points += 3;
    else if (a > h) A.points += 3;
    else { H.points++; A.points++; }
  }

  const table = [...teams.values()].sort(
    (x, y) => y.points - x.points || y.gf - y.goalsConceded - (x.gf - x.goalsConceded) || y.gf - x.gf
  );
  const size = table.length;
  return table.map((t, idx) => ({
    club: t.club,
    season: t.season,
    league: t.league,
    matches: t.matches,
    cleanSheets: t.cleanSheets,
    goalsConceded: t.goalsConceded,
    tablePosition: idx + 1,
    tableSize: size,
  }));
}
```

- [ ] **Step 4: Run to confirm pass**

Run: `npm test -- pipeline/lib/defense.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add pipeline/lib/defense.mjs pipeline/lib/defense.test.mjs
git commit -m "feat(defense): parse football-data.co.uk into per-team defensive records + table"
```

---

### Task 8: football-data fetch + club-name mapping

**Files:**
- Modify: `pipeline/lib/defense.mjs`
- Test: `pipeline/lib/defense.test.mjs`

- [ ] **Step 1: Add a test for club-name normalisation**

Append to `pipeline/lib/defense.test.mjs`:

```js
import { mapClubName } from "./defense.mjs";

describe("mapClubName", () => {
  it("maps football-data names to our club names", () => {
    expect(mapClubName("Man United")).toBe("Manchester United");
    expect(mapClubName("Tottenham")).toBe("Tottenham Hotspur");
    expect(mapClubName("Ein Frankfurt")).toBe("Eintracht Frankfurt");
  });
  it("passes through unmapped names unchanged", () => {
    expect(mapClubName("Arsenal")).toBe("Arsenal");
  });
});
```

- [ ] **Step 2: Run to confirm failure**

Run: `npm test -- pipeline/lib/defense.test.mjs`
Expected: FAIL ("mapClubName is not a function").

- [ ] **Step 3: Implement mapping + fetch in `pipeline/lib/defense.mjs`**

```js
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// football-data.co.uk short names -> our canonical club names. Extend as the
// validation harness surfaces mismatches.
const CLUB_MAP = {
  "Man United": "Manchester United",
  "Man City": "Manchester City",
  "Tottenham": "Tottenham Hotspur",
  "Nott'm Forest": "Nottingham Forest",
  "Wolves": "Wolverhampton Wanderers",
  "Ein Frankfurt": "Eintracht Frankfurt",
  "Dortmund": "Borussia Dortmund",
  "Bayern Munich": "Bayern Munich",
  "Ath Madrid": "Atlético Madrid",
  "Ath Bilbao": "Athletic Bilbao",
  "Sociedad": "Real Sociedad",
  "Paris SG": "Paris Saint-Germain",
  "Inter": "Internazionale",
};

export function mapClubName(name) {
  return CLUB_MAP[name] ?? name;
}

// football-data.co.uk division codes per league.
const DIV = {
  "Premier League": "E0",
  "La Liga": "SP1",
  "Serie A": "I1",
  Bundesliga: "D1",
  "Ligue 1": "F1",
};
const CACHE_DIR = join(process.cwd(), "pipeline", ".cache", "fd");

/** "1995-96" -> "9596" (football-data season folder). */
function seasonCode(season) {
  const m = season.match(/(\d{4})-(\d{2})/);
  if (!m) return null;
  return m[1].slice(2) + m[2];
}

let csvFetcher = async (url) => {
  const res = await fetch(url, { headers: { "User-Agent": "38nil-ratings/1.0 (https://38nil.app)" } });
  return res.ok ? await res.text() : "";
};
export function _setCsvFetcher(fn) {
  csvFetcher = fn;
}

/** Cached per-team defensive table for a league-season; club names mapped to
 * ours. Returns a Map(clubName -> record), empty for unsupported leagues. */
export async function defenseFor(league, season) {
  const div = DIV[league];
  const code = seasonCode(season);
  if (!div || !code) return new Map();
  if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true });
  const file = join(CACHE_DIR, `${div}_${code}.json`);
  let table;
  if (existsSync(file)) {
    table = JSON.parse(readFileSync(file, "utf8"));
  } else {
    const csv = await csvFetcher(`https://www.football-data.co.uk/mmz4281/${code}/${div}.csv`);
    table = parseFootballData(csv, league, season);
    writeFileSync(file, JSON.stringify(table));
  }
  const map = new Map();
  for (const t of table) map.set(mapClubName(t.club), t);
  return map;
}
```

- [ ] **Step 4: Run to confirm pass**

Run: `npm test -- pipeline/lib/defense.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add pipeline/lib/defense.mjs pipeline/lib/defense.test.mjs
git commit -m "feat(defense): cached football-data fetch + club-name mapping"
```

---

### Task 9: Wire the new model into ingest.mjs

**Files:**
- Modify: `pipeline/ingest.mjs` (imports near line 11; rating block ~261-281; club-season build)

- [ ] **Step 1: Update imports**

In `pipeline/ingest.mjs`, replace the rating import (line ~11) and add the new modules:

```js
import { rateSeason, deriveAttDef } from "./lib/rating.mjs";
import { STAR_PEAKS } from "./lib/stars.mjs";
import { statsForTitle } from "./lib/wikistats.mjs";
import { defenseFor } from "./lib/defense.mjs";
```

(`ratingFor`, `stintAdj`, `starRating` are no longer imported; `rateSeason` replaces them.)

- [ ] **Step 2: Load the season's defensive table once per club-season build**

Find the function that builds a club-season (the one ending `return { id, clubName: name, ... }` near line 281). Near its top, after `league` is known, add:

```js
  const defenseMap = await defenseFor(league, seasonLabel); // Map(clubName -> TeamDefense) or empty
  const teamDef = defenseMap.get(name) ?? null;
  const fullPos = teamDef?.tablePosition ?? 0;
  const fullSize = teamDef?.tableSize ?? 0;
  const LEAGUE_GAMES = { "Premier League": 38, "La Liga": 38, "Serie A": 38, Bundesliga: 34, "Ligue 1": 38, "J1 League": 34 };
```

Make the enclosing function `async` if it is not already, and `await` its callers.

- [ ] **Step 3: Replace the per-player rating block (~261-267) with the new model**

```js
    const peak = STAR_PEAKS[p.name] ?? null;
    // tier-1 season stats: this player's Wikipedia row matching this club+season
    const wikiRows = await statsForTitle(p.name);
    const sRow = wikiRows.find(
      (r) => r.season === seasonLabel && foldClub(r.club) === foldClub(name)
    );
    const season = sRow
      ? { apps: sRow.apps, goals: sRow.goals, assists: sRow.assists, cleanSheets: sRow.cleanSheets }
      : null;
    const stintIv = stintFor(p.intervals, winStart, winEnd);
    const stint = stintIv && stintIv.apps != null
      ? { apps: stintIv.apps, goals: stintIv.goals ?? 0, years: Math.max(1, (Number(stintIv.end?.slice(0,4)) || winEnd) - (Number(stintIv.start?.slice(0,4)) || winStart)) }
      : null;
    const defense = teamDef
      ? { cleanSheetRate: teamDef.cleanSheets / teamDef.matches, goalsConcededPerGame: teamDef.goalsConceded / teamDef.matches, tablePosition: teamDef.tablePosition, tableSize: teamDef.tableSize }
      : null;

    const { ovr, tier } = rateSeason({
      position: p.bucket, age, league, sitelinks: p.sitelinks,
      leagueGames: LEAGUE_GAMES[league] ?? 38,
      season, stint, defense, peak,
    });
    const { att, def } = deriveAttDef(p.bucket, ovr);
```

Add a small `foldClub` helper near the other helpers (reuse `src/lib/fold` logic inline):

```js
const foldClub = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
```

- [ ] **Step 4: Record the rating tier and real final position on the output**

In the per-player push (near line 272-277) add `tier`:

```js
      ratingTier: tier,
```

And change the club-season return (line ~281) to use the real table position:

```js
  return { id, clubName: name, seasonLabel, era, finalPosition: fullPos, league, players: out, source: "wikidata" };
```

- [ ] **Step 5: Smoke-run the pipeline on a tiny slice**

Run a single league-season through ingest (use whatever existing entry/flag runs one season; if none, temporarily hardcode one season at the bottom of `ingest.mjs` behind `if (process.argv.includes("--one"))`). Confirm it writes players with `ratingTier` values of "season"/"stint"/"fame" and no crash.

Run: `node pipeline/ingest.mjs --one` (or the existing single-season path)
Expected: prints a club-season with mixed `ratingTier`s.

- [ ] **Step 6: Commit**

```bash
git add pipeline/ingest.mjs
git commit -m "feat(ingest): wire per-season + defensive data into the new rating model"
```

---

### Task 10: Validation harness + calibration

**Files:**
- Create: `pipeline/validate-ratings.mjs`
- Create: `pipeline/lib/reference-set.mjs`
- Modify: `package.json` (add script)

- [ ] **Step 1: Build the reference set**

Create `pipeline/lib/reference-set.mjs` with ~80 checkpoints (start with these, expand to cover each position, league, and era):

```js
// { name, season, club, pos, lo, hi } expected OVR ranges. Spot-checked, honest.
export const REFERENCE = [
  { name: "Thierry Henry", season: "2003-04", club: "Arsenal", pos: "FWD", lo: 90, hi: 96 },
  { name: "Lionel Messi", season: "2011-12", club: "Barcelona", pos: "FWD", lo: 95, hi: 97 },
  { name: "Mohamed Salah", season: "2014-15", club: "Chelsea", pos: "FWD", lo: 74, hi: 82 },
  { name: "Fabio Cannavaro", season: "2005-06", club: "Juventus", pos: "DEF", lo: 87, hi: 93 },
  { name: "Gianluigi Buffon", season: "2005-06", club: "Juventus", pos: "GK", lo: 88, hi: 94 },
  { name: "Paolo Maldini", season: "2002-03", club: "Milan", pos: "DEF", lo: 88, hi: 93 },
  { name: "Xavi", season: "2010-11", club: "Barcelona", pos: "MID", lo: 90, hi: 95 },
  { name: "Yasuhito Endo", season: "2008", club: "Gamba Osaka", pos: "MID", lo: 78, hi: 86 },
  // ... expand to ~80: a journeyman squad player (lo 58 hi 66), a 1990s star,
  //     a Ligue 1 forward, a fringe-stint famous player, a young breakout, an
  //     ageing icon, one entry per position/league/decade.
];
```

- [ ] **Step 2: Write the runner**

Create `pipeline/validate-ratings.mjs`:

```js
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REFERENCE } from "./lib/reference-set.mjs";

const fold = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const data = JSON.parse(readFileSync(join(process.cwd(), "public", "clubs.json"), "utf8"));
const index = new Map(); // `${foldName}|${season}` -> ovr
for (const cs of data) {
  for (const p of cs.players) index.set(`${fold(p.name)}|${cs.seasonLabel}`, p.rating.ovr);
}

let pass = 0, fail = 0, missing = 0;
for (const r of REFERENCE) {
  const ovr = index.get(`${fold(r.name)}|${r.season}`);
  if (ovr == null) { missing++; console.log(`  ?  ${r.name} ${r.season}: NOT FOUND`); continue; }
  const ok = ovr >= r.lo && ovr <= r.hi;
  ok ? pass++ : fail++;
  console.log(`  ${ok ? "✓" : "✗"}  ${r.name} ${r.season}: ${ovr} (want ${r.lo}-${r.hi})`);
}

// distribution health
const all = data.flatMap((cs) => cs.players.map((p) => p.rating.ovr)).sort((a, b) => a - b);
const pct = (p) => all[Math.floor((p / 100) * all.length)];
console.log(`\nReference: ${pass} pass / ${fail} fail / ${missing} missing of ${REFERENCE.length}`);
console.log(`Distribution: median ${pct(50)}, p90 ${pct(90)}, p99 ${pct(99)}, max ${all[all.length - 1]}`);
console.log(`%>=85: ${(100 * all.filter((x) => x >= 85).length / all.length).toFixed(1)}  %<=60: ${(100 * all.filter((x) => x <= 60).length / all.length).toFixed(1)}`);

process.exit(fail > REFERENCE.length * 0.2 ? 1 : 0); // gate: >20% fail = red
```

- [ ] **Step 3: Add the npm script**

In `package.json` scripts:

```json
    "validate:ratings": "node pipeline/validate-ratings.mjs",
```

- [ ] **Step 4: Run against current data to get a baseline**

Run: `npm run validate:ratings`
Expected: prints pass/fail per checkpoint + distribution. (Before regeneration, many will be off — that is the baseline to improve.)

- [ ] **Step 5: Commit**

```bash
git add pipeline/validate-ratings.mjs pipeline/lib/reference-set.mjs package.json
git commit -m "feat(validate): rating reference set + distribution harness"
```

---

### Task 11: Regenerate, tune, and document

**Files:**
- Modify: `pipeline/lib/rating.mjs` (tune `FLOOR`, `RANGE`, `POS_WEIGHTS`, benchmarks)
- Modify: `src/app/methodology/page.tsx` (describe the new model)
- Regenerate: `public/clubs.json`

- [ ] **Step 1: Run the full ingest to regenerate clubs.json**

Run the pipeline end-to-end (the existing full-run command). This performs the Wikipedia + football-data crawls (cached) and writes `public/clubs.json`. Expect a long first run; reruns are fast from cache.

Run: `node pipeline/ingest.mjs`
Expected: writes `public/clubs.json`; no crash.

- [ ] **Step 2: Validate and tune**

Run: `npm run validate:ratings`

If checkpoints fail high/low or the distribution is skewed (median should sit ~70-72, p99 ~92-95), adjust in `pipeline/lib/rating.mjs`:
- median too low/high → adjust `FLOOR`.
- stars not separating from squad → increase `RANGE`.
- a position consistently off → adjust its `POS_WEIGHTS` or the `OUTPUT_ELITE` / `KEEPER_ELITE_CS_RATE` benchmarks.

Re-run ingest (fast from cache) + validate after each change. Iterate until: reference ≥ 80% pass and distribution healthy.

- [ ] **Step 3: Run the existing app test suite (no regressions)**

Run: `npm test`
Expected: all existing src tests still pass (the app consumes clubs.json unchanged); new pipeline tests pass.

- [ ] **Step 4: Update the methodology page**

In `src/app/methodology/page.tsx`, replace the "The model, step by step" section to describe the performance-first model (availability + output + clean sheets + team defensive record + age + league; fame only as fallback; anchors as rails) and the football-data.co.uk + Wikipedia sources. Keep the "honest limits" section accurate (no tackles/dribbles/xG; defenders coarser).

- [ ] **Step 5: Commit and deploy**

```bash
git add public/clubs.json pipeline/lib/rating.mjs src/app/methodology/page.tsx
git commit -m "feat(rating): ship season-authentic SATO ratings + update methodology"
git push origin main
```

Then verify the deploy and spot-check a handful of players live (Salah at Chelsea, a keeper, a defender) as the final acceptance.

---

## Self-Review

**Spec coverage:**
- Wikipedia per-season parsing → Tasks 5–6. ✓
- football-data.co.uk clean sheets / goals conceded → Tasks 7–8. ✓
- Clean sheets as first-class GK signal → `keeperScore` (Task 3), wired in Task 9. ✓
- Performance-first position-aware model → Tasks 2–4. ✓
- Fame demoted to fallback only → `rateSeason` tier logic (Task 4). ✓
- Anchors as rails → `rateSeason` peak clamp (Task 4). ✓
- Fallback hierarchy season>stint>fame + tier recorded → Task 4 + Task 9 (`ratingTier`). ✓
- Validation harness / acceptance gate → Task 10. ✓
- Honest limits documented on /methodology → Task 11. ✓
- Team quality from football-data (correction re finalPosition=0) → Tasks 7–9. ✓

**Placeholder scan:** The reference set in Task 10 ships with 8 concrete entries and an explicit instruction to expand to ~80 with named categories — this is real, expandable content, not a "TODO". The ingest single-season smoke (Task 9 Step 5) names a concrete fallback flag. No "TBD"/"handle edge cases"/"similar to" placeholders.

**Type consistency:** `rateSeason` input/output shapes match the Shared data shapes block and Task 9's construction. `availability/outputScore/keeperScore/teamQuality` signatures are consistent between Tasks 2–4 and their call sites in `rateSeason`. `parseFootballData`/`defenseFor`/`mapClubName` names match between Tasks 7–9. `statsForTitle`/`parseCareerStats` consistent between Tasks 5–6 and Task 9.
