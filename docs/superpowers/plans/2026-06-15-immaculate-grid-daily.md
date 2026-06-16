# Immaculate Grid Daily — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a third daily game — a 3×3 "Immaculate Grid" at `/grid` where each cell is a row-club × column-criterion (club or nationality) intersection, filled by naming a player, scored by player rarity, with a shareable emoji grid.

**Architecture:** A pure, fully-unit-tested lib (`src/lib/grid.ts`) builds player/club/nation indexes from the already-loaded `ClubSeason[]`, deterministically generates a solvable daily grid from the date seed, validates guesses, and scores rarity. A thin client page (`src/app/grid/page.tsx`) mirrors the existing Liar/Puzzle dailies for data loading (`useDraftStore`), result persistence (`useClientValue` + localStorage), and sharing (`openXShare`). Nav, i18n, cross-links, sitemap, and `llms.txt` get the new route.

**Tech Stack:** Next.js 16 App Router (client component), React 19, TypeScript, Zustand (`useDraftStore`), Vitest. Reuses `@/engine` (`createRng`, `todayKey`, `ClubSeason`, `SeedPlayer`), `@/lib/fold`, `@/lib/slug` (`clubSlug`), `@/lib/displayName`, `@/lib/flags` (`flagOf`), `@/lib/shareX` (`openXShare`), `@/lib/site` (`SITE_URL`).

**Spec:** `docs/superpowers/specs/2026-06-15-immaculate-grid-daily-design.md`

**Run all tests with:** `npx vitest run` · **Typecheck/build with:** `npm run build`

---

## File Structure

| File | Responsibility |
|------|----------------|
| `src/lib/grid.ts` (new) | Pure domain: `rarityPoints`, `buildIndex`, `cellMatch`, `cellCount`, `generateGrid`, `searchPlayers`, and the `GridIndex`/`DailyGrid`/`GridCol`/`Suggestion` types. No React, no I/O. |
| `src/lib/grid.test.ts` (new) | Unit tests for every exported function. |
| `src/state/storage.ts` (edit) | `GridOutcome` type + `getGridResult`/`saveGridResult`, mirroring the Puzzle/Liar pattern. |
| `src/app/grid/page.tsx` (new) | The client game UI: data load, grid render, cell input + autocomplete, guesses, finish + share. |
| `src/components/NavLinks.tsx` (edit) | Add the desktop "Grid" nav entry. |
| `src/lib/i18n.ts` (edit) | `nav.grid` string in all 5 locales. |
| `src/app/daily/page.tsx`, `src/app/puzzle/page.tsx`, `src/app/liar/page.tsx` (edit) | Reciprocal cross-links. |
| `src/app/sitemap.ts` (edit) | Add `/grid` at priority 0.9. |
| `public/llms.txt` (edit) | List `/grid`. |

**Player identity:** a player is keyed by `fold(name)` (diacritic-folded), exactly as the Liar daily keys club rosters — homonyms intentionally merge, consistent with the in-app record book.

---

## Task 1: `rarityPoints` — fame → rarity scoring

**Files:**
- Create: `src/lib/grid.ts`
- Test: `src/lib/grid.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/lib/grid.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { rarityPoints } from "./grid";

describe("rarityPoints", () => {
  it("a barely-known player (sl=1) scores high", () => {
    expect(rarityPoints(1, 70)).toBe(85);
  });

  it("a global superstar (high sl) scores near the floor", () => {
    expect(rarityPoints(120, 90)).toBe(5);
  });

  it("rarer beats more famous", () => {
    expect(rarityPoints(2, 75)).toBeGreaterThan(rarityPoints(50, 75));
  });

  it("falls back to rating when sitelinks are missing", () => {
    // famous (high ovr) => less rare; capped at 60
    expect(rarityPoints(undefined, 90)).toBe(20);
    expect(rarityPoints(undefined, 50)).toBe(60);
  });

  it("always returns within 5..99", () => {
    for (const sl of [undefined, 0, 1, 5, 50, 500]) {
      const r = rarityPoints(sl, 80);
      expect(r).toBeGreaterThanOrEqual(5);
      expect(r).toBeLessThanOrEqual(99);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: FAIL — `rarityPoints` is not exported (module/file missing).

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/grid.ts` with:

```ts
/** Map a player's fame to 1..99 rarity points: obscure scores high, famous low.
 *  `sl` = Wikipedia sitelinks (more sitelinks = more famous). When absent
 *  (curated squads, data gaps) fall back to a rating proxy so every valid
 *  answer still scores deterministically. */
export function rarityPoints(sl: number | undefined, ovr: number): number {
  if (sl != null && sl > 0) {
    const pts = Math.round(99 - 14 * Math.log2(sl + 1));
    return Math.max(5, Math.min(99, pts));
  }
  return Math.max(5, Math.min(60, Math.round(110 - ovr)));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/grid.ts src/lib/grid.test.ts
git commit -m "feat(grid): rarity scoring from Wikipedia sitelinks"
```

---

## Task 2: `buildIndex` — player/club/nation indexes

**Files:**
- Modify: `src/lib/grid.ts`
- Test: `src/lib/grid.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/grid.test.ts`:

```ts
import { buildIndex } from "./grid";
import type { ClubSeason, SeedPlayer } from "@/engine";

function pl(name: string, nationality: string, ovr: number, sl?: number): SeedPlayer {
  return { id: name, name, position: "MID", nationality, rating: { ovr, att: ovr, def: ovr }, ...(sl != null ? { sl } : {}) } as SeedPlayer;
}
function cs(clubName: string, seasonLabel: string, players: SeedPlayer[]): ClubSeason {
  return { id: `${clubName}-${seasonLabel}`, clubName, seasonLabel, era: 2010, finalPosition: 1, players, league: "Test League" };
}

const SEASONS: ClubSeason[] = [
  cs("Arsenal", "2003-04", [pl("Thierry Henry", "France", 92, 200), pl("Robert Pirès", "France", 86, 60)]),
  cs("Arsenal", "2004-05", [pl("Thierry Henry", "France", 91, 200), pl("Cesc Fàbregas", "Spain", 80, 90)]),
  cs("Barcelona", "2010-11", [pl("Cesc Fàbregas", "Spain", 86, 90), pl("Lionel Messi", "Argentina", 95, 300)]),
];

describe("buildIndex", () => {
  const idx = buildIndex(SEASONS);

  it("maps a player to every club he appeared for", () => {
    expect(idx.playerClubs.get("cesc fabregas")).toEqual(new Set(["arsenal", "barcelona"]));
  });

  it("records club membership in both directions", () => {
    expect(idx.clubMembers.get("arsenal")?.has("thierry henry")).toBe(true);
  });

  it("counts squad-seasons per club", () => {
    expect(idx.clubSeasonCount.get("arsenal")).toBe(2);
    expect(idx.clubSeasonCount.get("barcelona")).toBe(1);
  });

  it("stores nationality and a diacritic-correct display name", () => {
    expect(idx.nationOf.get("cesc fabregas")).toBe("Spain");
    expect(idx.display.get("cesc fabregas")).toBe("Cesc Fàbregas");
  });

  it("counts distinct players per nation", () => {
    expect(idx.nationCount.get("France")).toBe(2); // Henry, Pirès
    expect(idx.nationCount.get("Spain")).toBe(1);  // Fàbregas (once, deduped)
  });

  it("assigns rarity from the player's max sitelinks", () => {
    // Messi (sl 300) is the least rare in the set
    const messi = idx.rarity.get("lionel messi")!;
    const pires = idx.rarity.get("robert pires")!;
    expect(pires).toBeGreaterThan(messi);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: FAIL — `buildIndex` is not exported.

- [ ] **Step 3: Write minimal implementation**

Add to `src/lib/grid.ts` (imports at top of file):

```ts
import type { ClubSeason, SeedPlayer } from "@/engine";
import { clubSlug } from "@/lib/slug";
import { fold } from "@/lib/fold";
import { displayName } from "@/lib/displayName";

export interface GridIndex {
  playerClubs: Map<string, Set<string>>;   // player key -> club slugs
  clubMembers: Map<string, Set<string>>;   // club slug -> player keys
  nationOf: Map<string, string>;           // player key -> nationality
  display: Map<string, string>;            // player key -> display name
  topClub: Map<string, string>;            // player key -> label of best-rated club (autocomplete hint)
  rarity: Map<string, number>;             // player key -> 1..99
  clubLabel: Map<string, string>;          // club slug -> club name
  clubSeasonCount: Map<string, number>;    // club slug -> squad-seasons in data
  nationCount: Map<string, number>;        // nationality -> distinct players
}

const NO_NATION = new Set(["", "—", "-"]);

function bucket(m: Map<string, Set<string>>, k: string): Set<string> {
  let s = m.get(k);
  if (!s) { s = new Set(); m.set(k, s); }
  return s;
}

export function buildIndex(clubSeasons: ClubSeason[]): GridIndex {
  const playerClubs = new Map<string, Set<string>>();
  const clubMembers = new Map<string, Set<string>>();
  const nationOf = new Map<string, string>();
  const display = new Map<string, string>();
  const topClub = new Map<string, string>();
  const clubLabel = new Map<string, string>();
  const clubSeasonCount = new Map<string, number>();
  const maxSl = new Map<string, number>();
  const bestOvr = new Map<string, number>();

  for (const cs of clubSeasons) {
    const slug = clubSlug(cs.clubName);
    if (!slug) continue;
    clubLabel.set(slug, cs.clubName);
    clubSeasonCount.set(slug, (clubSeasonCount.get(slug) ?? 0) + 1);
    for (const p of cs.players) {
      const key = fold(p.name);
      if (!key) continue;
      bucket(playerClubs, key).add(slug);
      bucket(clubMembers, slug).add(key);
      if (!NO_NATION.has(p.nationality)) nationOf.set(key, p.nationality);

      const prev = display.get(key);
      if (!prev || p.name.normalize("NFD").length > prev.normalize("NFD").length) display.set(key, p.name);

      const sl = (p as SeedPlayer & { sl?: number }).sl;
      if (sl != null && sl > (maxSl.get(key) ?? -1)) maxSl.set(key, sl);
      if (p.rating.ovr > (bestOvr.get(key) ?? -1)) {
        bestOvr.set(key, p.rating.ovr);
        topClub.set(key, cs.clubName);
      }
    }
  }

  for (const [key, name] of display) display.set(key, displayName(name));

  const rarity = new Map<string, number>();
  for (const key of playerClubs.keys()) rarity.set(key, rarityPoints(maxSl.get(key), bestOvr.get(key) ?? 60));

  const nationCount = new Map<string, number>();
  for (const nat of nationOf.values()) nationCount.set(nat, (nationCount.get(nat) ?? 0) + 1);

  return { playerClubs, clubMembers, nationOf, display, topClub, rarity, clubLabel, clubSeasonCount, nationCount };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: PASS (all Task 1 + Task 2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/grid.ts src/lib/grid.test.ts
git commit -m "feat(grid): build player/club/nation indexes"
```

---

## Task 3: `cellMatch` + `cellCount` — the intersection predicate

**Files:**
- Modify: `src/lib/grid.ts`
- Test: `src/lib/grid.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/grid.test.ts`:

```ts
import { cellMatch, cellCount, type GridCol } from "./grid";

describe("cellMatch / cellCount", () => {
  const idx = buildIndex(SEASONS);
  const barcaCol: GridCol = { kind: "club", slug: "barcelona", label: "Barcelona" };
  const spainCol: GridCol = { kind: "nation", nation: "Spain", label: "Spain" };
  const franceCol: GridCol = { kind: "nation", nation: "France", label: "France" };

  it("accepts a player who satisfies both axes (Arsenal × Barcelona = Fàbregas)", () => {
    expect(cellMatch(idx, "cesc fabregas", "arsenal", barcaCol)).toBe(true);
  });

  it("rejects a player missing the row club (Henry never played Barcelona)", () => {
    expect(cellMatch(idx, "thierry henry", "barcelona", spainCol)).toBe(false);
  });

  it("rejects a player of the wrong nationality (Arsenal × Spain ≠ Henry)", () => {
    expect(cellMatch(idx, "thierry henry", "arsenal", spainCol)).toBe(false);
  });

  it("rejects an unknown player", () => {
    expect(cellMatch(idx, "nobody", "arsenal", franceCol)).toBe(false);
  });

  it("counts all valid players in a cell (Arsenal × France = Henry + Pirès)", () => {
    expect(cellCount(idx, "arsenal", franceCol)).toBe(2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: FAIL — `cellMatch`/`cellCount`/`GridCol` not exported.

- [ ] **Step 3: Write minimal implementation**

Add to `src/lib/grid.ts`:

```ts
export type GridCol =
  | { kind: "club"; slug: string; label: string }
  | { kind: "nation"; nation: string; label: string };

/** Does this player satisfy the row club AND the column criterion? */
export function cellMatch(index: GridIndex, key: string, rowSlug: string, col: GridCol): boolean {
  const clubs = index.playerClubs.get(key);
  if (!clubs || !clubs.has(rowSlug)) return false;
  return col.kind === "club" ? clubs.has(col.slug) : index.nationOf.get(key) === col.nation;
}

/** How many players in our data satisfy this cell (for solvability checks). */
export function cellCount(index: GridIndex, rowSlug: string, col: GridCol): number {
  const members = index.clubMembers.get(rowSlug);
  if (!members) return 0;
  let n = 0;
  for (const key of members) if (cellMatch(index, key, rowSlug, col)) n++;
  return n;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/grid.ts src/lib/grid.test.ts
git commit -m "feat(grid): cell intersection predicate + counter"
```

---

## Task 4: `generateGrid` — the deterministic, solvable daily

**Files:**
- Modify: `src/lib/grid.ts`
- Test: `src/lib/grid.test.ts`

**Design note:** thresholds are parameters (production defaults: clubs with ≥6 squad-seasons, nations with ≥25 players, every cell ≥2 valid players). Tests pass small thresholds so a tiny fixture is solvable. The generator tracks the best-by-minimum-cell-coverage attempt and returns it if no perfect grid is found within the try budget, so a playable grid is *always* returned (this realises the spec's "fallback" intent deterministically — the RNG sequence is fixed by `dateKey`).

- [ ] **Step 1: Write the failing test**

Append to `src/lib/grid.test.ts`:

```ts
import { generateGrid, type DailyGrid } from "./grid";

// A fixture large enough to be solvable under relaxed thresholds.
function bigFixture(): ClubSeason[] {
  const out: ClubSeason[] = [];
  const clubs = ["Alpha", "Bravo", "Charlie", "Delta"];
  const nations = ["Aland", "Brazlandia", "Carpathia"];
  for (const club of clubs) {
    for (let yr = 0; yr < 3; yr++) {
      const players: SeedPlayer[] = [];
      // every club fields one player of each nationality each season
      for (const nat of nations) {
        players.push(pl(`${club} ${nat} ${yr}a`, nat, 80, 10));
        players.push(pl(`${club} ${nat} ${yr}b`, nat, 78, 30));
      }
      out.push(cs(club, `20${10 + yr}`, players));
    }
  }
  return out;
}

describe("generateGrid", () => {
  const idx = buildIndex(bigFixture());
  const opts = { minClubSeasons: 3, minNationPlayers: 6, minCell: 2, tries: 400 };

  it("is deterministic: same date -> identical grid", () => {
    const a = generateGrid(idx, "2026-06-15", opts);
    const b = generateGrid(idx, "2026-06-15", opts);
    expect(b).toEqual(a);
  });

  it("different dates can differ", () => {
    const a = generateGrid(idx, "2026-06-15", opts);
    const z = generateGrid(idx, "2026-12-31", opts);
    // not a hard guarantee, but over these two seeds the fixture yields different grids
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(z));
  });

  it("returns 3 rows (clubs) and 3 columns", () => {
    const g = generateGrid(idx, "2026-06-15", opts);
    expect(g.rows).toHaveLength(3);
    expect(g.cols).toHaveLength(3);
  });

  it("every cell is solvable (>= minCell players)", () => {
    const g: DailyGrid = generateGrid(idx, "2026-06-15", opts);
    for (const r of g.rows) for (const c of g.cols) {
      expect(cellCount(idx, r.slug, c)).toBeGreaterThanOrEqual(2);
    }
  });

  it("a club column is never equal to a row club (no trivial cell)", () => {
    const g = generateGrid(idx, "2026-06-15", opts);
    const rowSlugs = new Set(g.rows.map((r) => r.slug));
    for (const c of g.cols) if (c.kind === "club") expect(rowSlugs.has(c.slug)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: FAIL — `generateGrid`/`DailyGrid` not exported.

- [ ] **Step 3: Write minimal implementation**

Add to `src/lib/grid.ts` (add `createRng` to the `@/engine` import):

```ts
import { type ClubSeason, type SeedPlayer, createRng } from "@/engine";
```
*(replace the existing `import type { ClubSeason, SeedPlayer } from "@/engine";` line with the line above)*

Then append:

```ts
export interface GridClue { slug: string; label: string }

export interface DailyGrid {
  dateKey: string;
  rows: GridClue[]; // 3 clubs
  cols: GridCol[];  // 3 clubs or nations
}

export interface GenerateOpts {
  minClubSeasons?: number;   // default 6
  minNationPlayers?: number; // default 25
  minCell?: number;          // default 2
  tries?: number;            // default 400
  nationChance?: number;     // default 0.5
}

export function generateGrid(index: GridIndex, dateKey: string, opts: GenerateOpts = {}): DailyGrid {
  const minClubSeasons = opts.minClubSeasons ?? 6;
  const minNationPlayers = opts.minNationPlayers ?? 25;
  const minCell = opts.minCell ?? 2;
  const tries = opts.tries ?? 400;
  const nationChance = opts.nationChance ?? 0.5;

  const clubs = [...index.clubSeasonCount.entries()]
    .filter(([, n]) => n >= minClubSeasons).map(([slug]) => slug).sort();
  const nations = [...index.nationCount.entries()]
    .filter(([, n]) => n >= minNationPlayers).map(([nat]) => nat).sort();

  const rng = createRng(`grid:${dateKey}`);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const pickDistinct = <T,>(arr: T[], n: number): T[] => {
    const out: T[] = [];
    for (let g = 0; out.length < n && g < 500; g++) {
      const x = pick(arr);
      if (!out.includes(x)) out.push(x);
    }
    return out;
  };

  let best: DailyGrid = { dateKey, rows: [], cols: [] };
  let bestMin = -1;

  for (let t = 0; t < tries && clubs.length >= 3; t++) {
    const rowSlugs = pickDistinct(clubs, 3);
    if (rowSlugs.length < 3) break;
    const rows: GridClue[] = rowSlugs.map((slug) => ({ slug, label: index.clubLabel.get(slug)! }));

    const cols: GridCol[] = [];
    for (let c = 0; c < 3; c++) {
      const taken = new Set<string>([...rowSlugs, ...cols.flatMap((x) => (x.kind === "club" ? [x.slug] : []))]);
      const availClubs = clubs.filter((s) => !taken.has(s));
      const useNation = nations.length > 0 && (availClubs.length === 0 || rng() < nationChance);
      if (useNation) {
        const nat = pick(nations);
        cols.push({ kind: "nation", nation: nat, label: nat });
      } else {
        const slug = pick(availClubs.length ? availClubs : clubs);
        cols.push({ kind: "club", slug, label: index.clubLabel.get(slug)! });
      }
    }

    let min = Infinity;
    for (const r of rows) for (const col of cols) min = Math.min(min, cellCount(index, r.slug, col));
    if (min >= minCell) return { dateKey, rows, cols };
    if (min > bestMin) { bestMin = min; best = { dateKey, rows, cols }; }
  }

  return best;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/grid.ts src/lib/grid.test.ts
git commit -m "feat(grid): deterministic solvable daily grid generator"
```

---

## Task 5: `searchPlayers` — autocomplete

**Files:**
- Modify: `src/lib/grid.ts`
- Test: `src/lib/grid.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/grid.test.ts`:

```ts
import { searchPlayers, type Suggestion } from "./grid";

describe("searchPlayers", () => {
  const idx = buildIndex(SEASONS);

  it("ignores queries shorter than 2 chars", () => {
    expect(searchPlayers(idx, "h")).toEqual([]);
  });

  it("matches diacritics-insensitively and returns a display name + hint", () => {
    const res: Suggestion[] = searchPlayers(idx, "fabregas");
    expect(res[0].display).toBe("Cesc Fàbregas");
    expect(res[0].key).toBe("cesc fabregas");
    expect(res[0].hint.length).toBeGreaterThan(0);
  });

  it("ranks prefix matches first", () => {
    const res = searchPlayers(idx, "henr");
    expect(res[0].display).toBe("Thierry Henry");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: FAIL — `searchPlayers`/`Suggestion` not exported.

- [ ] **Step 3: Write minimal implementation**

Add to `src/lib/grid.ts`:

```ts
export interface Suggestion { key: string; display: string; hint: string }

export function searchPlayers(index: GridIndex, query: string, limit = 8): Suggestion[] {
  const q = fold(query.trim());
  if (q.length < 2) return [];
  const out: Suggestion[] = [];
  for (const [key, name] of index.display) {
    if (!key.includes(q)) continue;
    out.push({ key, display: name, hint: index.topClub.get(key) ?? index.nationOf.get(key) ?? "" });
    if (out.length >= limit * 4) break;
  }
  out.sort((a, b) => {
    const ap = fold(a.display).startsWith(q) ? 0 : 1;
    const bp = fold(b.display).startsWith(q) ? 0 : 1;
    return ap - bp || a.display.length - b.display.length;
  });
  return out.slice(0, limit);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/grid.test.ts`
Expected: PASS — the full `grid.test.ts` suite is green.

- [ ] **Step 5: Commit**

```bash
git add src/lib/grid.ts src/lib/grid.test.ts
git commit -m "feat(grid): player autocomplete search"
```

---

## Task 6: Result persistence (`getGridResult`/`saveGridResult`)

**Files:**
- Modify: `src/state/storage.ts` (after the Puzzle block, around line 322)
- Test: covered indirectly by the page; no separate unit test (mirrors the untested Puzzle/Liar storage helpers).

- [ ] **Step 1: Add the storage helpers**

In `src/state/storage.ts`, immediately after the `savePuzzleResult` function (the Puzzle block ending around line 322), add:

```ts
/** Daily Grid results (3×3 immaculate grid). */
export interface GridOutcome {
  filled: number;      // cells filled (0..9)
  score: number;       // total rarity points
  map: boolean[];      // length 9, row-major: which cells were filled
}
const GRID_KEY = "t38.grid.v1";
export function getGridResult(dateKey: string): GridOutcome | null {
  return read<Record<string, GridOutcome>>(GRID_KEY, {})[dateKey] ?? null;
}
export function saveGridResult(dateKey: string, o: GridOutcome): void {
  const all = read<Record<string, GridOutcome>>(GRID_KEY, {});
  all[dateKey] = o;
  write(GRID_KEY, all);
}
```

- [ ] **Step 2: Verify it typechecks**

Run: `npx tsc --noEmit`
Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add src/state/storage.ts
git commit -m "feat(grid): persist daily grid result in localStorage"
```

---

## Task 7: The `/grid` page

**Files:**
- Create: `src/app/grid/page.tsx`

This is a client component mirroring `src/app/liar/page.tsx` and `src/app/puzzle/page.tsx` (data via `useDraftStore`, prior result via `useClientValue`, share via `openXShare`). No unit test — verified by typecheck, build, and manual play, exactly like the existing dailies.

- [ ] **Step 1: Create the page**

Create `src/app/grid/page.tsx`:

```tsx
"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { todayKey } from "@/engine";
import { useDraftStore } from "@/state/draftStore";
import {
  buildIndex, generateGrid, cellMatch, searchPlayers,
  type GridIndex, type DailyGrid, type Suggestion,
} from "@/lib/grid";
import { getGridResult, saveGridResult, type GridOutcome } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { openXShare } from "@/lib/shareX";
import { flagOf } from "@/lib/flags";
import { SITE_URL } from "@/lib/site";

const MAX_GUESSES = 9;

interface Filled { key: string; display: string; points: number }

export default function GridPage() {
  const today = todayKey();
  const { clubSeasons, dataLoaded, initData } = useDraftStore();
  const [filled, setFilled] = useState<Record<number, Filled>>({});
  const [guesses, setGuesses] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(false);
  const [tick, setTick] = useState(0);
  const [copied, setCopied] = useState(false);
  const prior = useClientValue<GridOutcome | null>(() => getGridResult(today), null, [today, tick]);

  useEffect(() => { initData(); }, [initData]);

  const index = useMemo<GridIndex | null>(() => (dataLoaded ? buildIndex(clubSeasons) : null), [clubSeasons, dataLoaded]);
  const grid = useMemo<DailyGrid | null>(() => (index ? generateGrid(index, today) : null), [index, today]);

  const filledCount = Object.keys(filled).length;
  const score = Object.values(filled).reduce((s, f) => s + f.points, 0);
  const usedKeys = useMemo(() => new Set(Object.values(filled).map((f) => f.key)), [filled]);
  const sessionOver = filledCount >= 9 || guesses >= MAX_GUESSES;
  const over = Boolean(prior) || sessionOver;

  const suggestions = useMemo<Suggestion[]>(
    () => (index && active != null ? searchPlayers(index, query) : []),
    [index, active, query],
  );

  // persist exactly once, when this session's game ends
  useEffect(() => {
    if (!saved && !prior && sessionOver) {
      const map = Array.from({ length: 9 }, (_, i) => Boolean(filled[i]));
      saveGridResult(today, { filled: filledCount, score, map });
      setSaved(true);
      setTick((t) => t + 1);
    }
  }, [saved, prior, sessionOver, filled, filledCount, score, today]);

  function choose(cell: number, s: Suggestion) {
    if (over || !grid || !index || filled[cell]) return;
    const row = grid.rows[Math.floor(cell / 3)];
    const col = grid.cols[cell % 3];
    const ok = !usedKeys.has(s.key) && cellMatch(index, s.key, row.slug, col);
    setGuesses((g) => g + 1);
    if (ok) setFilled((f) => ({ ...f, [cell]: { key: s.key, display: s.display, points: index.rarity.get(s.key) ?? 0 } }));
    setActive(null);
    setQuery("");
  }

  function resultMap(): boolean[] {
    return prior?.map ?? Array.from({ length: 9 }, (_, i) => Boolean(filled[i]));
  }
  function shareText(): string {
    const m = resultMap();
    const f = prior?.filled ?? filledCount;
    const sc = prior?.score ?? score;
    const rows = [0, 1, 2].map((r) => [0, 1, 2].map((c) => (m[r * 3 + c] ? "🟩" : "⬜")).join("")).join("\n");
    return `38-0 Grid · ${today}\n${rows}\n${f}/9 · ${sc} pts\n${SITE_URL}/grid`;
  }
  function copy() {
    navigator.clipboard?.writeText(shareText()).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  const guessesLeft = MAX_GUESSES - guesses;
  const colLabel = (c: DailyGrid["cols"][number]) => (c.kind === "nation" ? `${flagOf(c.nation)} ${c.label}`.trim() : c.label);

  return (
    <div className="mx-auto max-w-md px-5 py-8">
      <p className="chip-skew bg-grass text-pitch-900"><span>Daily Grid · {today}</span></p>
      <h1 className="mt-3 font-display text-2xl font-bold">Immaculate Grid</h1>
      <p className="mt-1 text-sm text-chalk-dim">
        Name a player for each square — he must have played for the row club <em>and</em> match the column. Nine guesses.
      </p>

      {!grid && <p className="mt-6 text-sm text-chalk-dim">Loading the record book…</p>}

      {grid && !prior && (
        <>
          <div className="mt-5 grid grid-cols-4 gap-1.5 text-center text-xs">
            <div />
            {grid.cols.map((c, i) => (
              <div key={`col${i}`} className="flex items-center justify-center rounded-md bg-pitch-800 px-1 py-2 font-semibold leading-tight">
                {colLabel(c)}
              </div>
            ))}
            {grid.rows.map((row, r) => (
              <div key={`row${r}`} className="contents">
                <div className="flex items-center justify-center rounded-md bg-pitch-800 px-1 py-2 font-semibold leading-tight">
                  {row.label}
                </div>
                {grid.cols.map((_, c) => {
                  const cell = r * 3 + c;
                  const f = filled[cell];
                  return (
                    <button
                      key={cell}
                      onClick={() => !over && !f && setActive(cell)}
                      disabled={over || Boolean(f)}
                      className={`flex aspect-square flex-col items-center justify-center rounded-md p-1 leading-tight transition-colors ${
                        f ? "bg-grass/20 ring-1 ring-grass" : active === cell ? "bg-pitch-700 ring-1 ring-gold" : "bg-pitch-850 hover:bg-pitch-800"
                      }`}
                    >
                      {f ? (
                        <>
                          <span className="line-clamp-2 text-[10px] font-medium">{f.display}</span>
                          <span className="mt-0.5 text-[10px] text-grass">+{f.points}</span>
                        </>
                      ) : (
                        <span className="text-chalk-dim/50">＋</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-chalk-dim">
            <span>{filledCount}/9 filled · {score} pts</span>
            <span className="tnum">{guessesLeft} guess{guessesLeft === 1 ? "" : "es"} left</span>
          </div>

          {active != null && !over && (
            <div className="mt-3 rounded-xl border border-pitch-600/70 bg-pitch-850 p-3">
              <p className="mb-2 text-xs text-chalk-dim">
                {grid.rows[Math.floor(active / 3)].label} <span className="text-chalk-dim/50">×</span> {colLabel(grid.cols[active % 3])}
              </p>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a player…"
                className="w-full rounded-lg bg-pitch-900 px-3 py-2 text-sm outline-none ring-1 ring-pitch-600 focus:ring-grass"
              />
              {suggestions.length > 0 && (
                <ul className="mt-2 max-h-56 space-y-1 overflow-auto">
                  {suggestions.map((s) => (
                    <li key={s.key}>
                      <button
                        onClick={() => choose(active, s)}
                        disabled={usedKeys.has(s.key)}
                        className="flex w-full items-center justify-between rounded-lg bg-pitch-800 px-3 py-2 text-left text-sm hover:bg-pitch-700 disabled:opacity-40"
                      >
                        <span className="truncate">{s.display}</span>
                        <span className="ml-2 shrink-0 text-xs text-chalk-dim">{usedKeys.has(s.key) ? "used" : s.hint}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button onClick={() => { setActive(null); setQuery(""); }} className="mt-2 text-xs text-chalk-dim hover:text-chalk">
                Cancel
              </button>
            </div>
          )}
        </>
      )}

      {(over || prior) && grid && (
        <div className="reveal mt-6 rounded-2xl border border-pitch-600/70 bg-pitch-850 p-5 text-center">
          <div className="font-display text-2xl font-bold text-grass">{prior?.filled ?? filledCount}/9</div>
          <p className="mt-1 text-sm text-chalk-dim">{prior?.score ?? score} rarity points</p>
          <pre className="mx-auto mt-3 w-max text-lg leading-tight">
{resultMap().map((v, i) => (v ? "🟩" : "⬜") + ((i + 1) % 3 === 0 && i < 8 ? "\n" : "")).join("")}
          </pre>
          <div className="mt-4 flex justify-center gap-2">
            <button onClick={copy} className="rounded-full bg-grass px-5 py-2 text-sm font-semibold text-pitch-900">
              {copied ? "Copied ✓" : "Share"}
            </button>
            <button onClick={() => openXShare(shareText())} className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2 text-sm font-semibold text-chalk">
              𝕏 Post
            </button>
          </div>
          <p className="mt-3 text-[11px] text-chalk-dim/60">New grid tomorrow.</p>
        </div>
      )}

      <p className="mt-6 text-center text-[11px] leading-relaxed text-chalk-dim/70">
        Answers come from the 38-0 database (~25 kept players per squad-season), so it&apos;s our own universe — some real-world answers won&apos;t be in here.
      </p>

      <p className="mt-4 text-center text-xs text-chalk-dim">
        More dailies:{" "}
        <Link href="/daily" className="text-gold underline-offset-2 hover:underline">Liga do Dia</Link>
        {" · "}
        <Link href="/puzzle" className="text-grass underline-offset-2 hover:underline">Guess the XI</Link>
        {" · "}
        <Link href="/liar" className="text-rust underline-offset-2 hover:underline">Liar&apos;s XI</Link>
      </p>
    </div>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors. (If `chip-skew`, `bg-pitch-850`, `text-rust` etc. are flagged, they are existing Tailwind utilities used by the Liar/Puzzle pages — no action needed.)

- [ ] **Step 3: Build**

Run: `npm run build`
Expected: build succeeds and lists `/grid` as a route.

- [ ] **Step 4: Manual smoke test**

Run: `npm run dev`, open `http://localhost:3000/grid`. Verify: the grid renders 3 row clubs + 3 columns; tapping a cell opens the search; a correct player fills the cell with `+points`; a wrong/used pick spends a guess; at 9 filled or 0 guesses the finish card shows the emoji grid + score; Share copies the text; reloading shows the same grid (determinism) and the persisted result.

- [ ] **Step 5: Commit**

```bash
git add src/app/grid/page.tsx
git commit -m "feat(grid): /grid daily game page"
```

---

## Task 8: Navigation + i18n

**Files:**
- Modify: `src/components/NavLinks.tsx`
- Modify: `src/lib/i18n.ts`

- [ ] **Step 1: Add the nav entry**

In `src/components/NavLinks.tsx`, add a `/grid` row to the `LINKS` array, right after the `/puzzle` row:

```ts
  ["/puzzle", "Puzzle", "nav.puzzle"],
  ["/grid", "Grid", "nav.grid"],
```

- [ ] **Step 2: Add the i18n string**

In `src/lib/i18n.ts`, add to the `STRINGS` object directly after the `"nav.puzzle"` line:

```ts
  "nav.grid": { en: "Grid", de: "Raster", es: "Cuadrícula", fr: "Grille", pt: "Grade" },
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/NavLinks.tsx src/lib/i18n.ts
git commit -m "feat(grid): add Grid to nav + i18n"
```

---

## Task 9: Cross-links from the other dailies

**Files:**
- Modify: `src/app/daily/page.tsx`
- Modify: `src/app/puzzle/page.tsx`
- Modify: `src/app/liar/page.tsx`

- [ ] **Step 1: Daily → Grid**

In `src/app/daily/page.tsx`, find the active-screen footer paragraph (the friends-league cross-link near the end of the `return`):

```tsx
      <p className="mt-4 pb-8 text-center text-xs text-chalk-dim">
        <Link href="/friends" className="text-gold underline-offset-2 hover:underline">
          👥 Friends league: private table for your group →
        </Link>
      </p>
```

Replace it with:

```tsx
      <p className="mt-4 text-center text-xs text-chalk-dim">
        <Link href="/friends" className="text-gold underline-offset-2 hover:underline">
          👥 Friends league: private table for your group →
        </Link>
      </p>
      <p className="mt-2 pb-8 text-center text-xs text-chalk-dim">
        New daily:{" "}
        <Link href="/grid" className="text-grass underline-offset-2 hover:underline">
          play today&apos;s Immaculate Grid →
        </Link>
      </p>
```

- [ ] **Step 2: Puzzle → Grid**

In `src/app/puzzle/page.tsx`, find:

```tsx
              <p className="mt-3 text-[11px] text-chalk-dim/60">
                New squad tomorrow. Meanwhile:{" "}
                <Link href="/liar" className="text-rust underline-offset-2 hover:underline">
                  Liar&apos;s XI →
                </Link>
              </p>
```

Replace with:

```tsx
              <p className="mt-3 text-[11px] text-chalk-dim/60">
                New squad tomorrow. Meanwhile:{" "}
                <Link href="/liar" className="text-rust underline-offset-2 hover:underline">
                  Liar&apos;s XI
                </Link>
                {" · "}
                <Link href="/grid" className="text-grass underline-offset-2 hover:underline">
                  Daily Grid →
                </Link>
              </p>
```

- [ ] **Step 3: Liar → Grid**

In `src/app/liar/page.tsx`, find the footer:

```tsx
      <p className="mt-6 text-center text-xs text-chalk-dim">
        More dailies:{" "}
        <Link href="/daily" className="text-gold underline-offset-2 hover:underline">Liga do Dia</Link>
        {" · "}
        <Link href="/puzzle" className="text-grass underline-offset-2 hover:underline">Guess the XI</Link>
      </p>
```

Replace with:

```tsx
      <p className="mt-6 text-center text-xs text-chalk-dim">
        More dailies:{" "}
        <Link href="/daily" className="text-gold underline-offset-2 hover:underline">Liga do Dia</Link>
        {" · "}
        <Link href="/puzzle" className="text-grass underline-offset-2 hover:underline">Guess the XI</Link>
        {" · "}
        <Link href="/grid" className="text-grass underline-offset-2 hover:underline">Daily Grid</Link>
      </p>
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/app/daily/page.tsx src/app/puzzle/page.tsx src/app/liar/page.tsx
git commit -m "feat(grid): cross-link the Grid from the other dailies"
```

---

## Task 10: Sitemap + llms.txt

**Files:**
- Modify: `src/app/sitemap.ts`
- Modify: `public/llms.txt`

- [ ] **Step 1: Inspect the sitemap's daily entries**

Read `src/app/sitemap.ts` and locate where `/puzzle` (or `/liar`) is added with a priority. The helper is `page(path, priority)` (see line ~23, `page(\`/clubs/${slug}\`, 0.6)`).

- [ ] **Step 2: Add `/grid`**

Add a `/grid` entry alongside the other dailies at priority `0.9`. If the file lists them explicitly, add:

```ts
    page("/grid", 0.9),
```

next to the existing `page("/puzzle", 0.9)` / `page("/liar", 0.9)` entries. (Match whatever exact form the neighbouring daily entries use.)

- [ ] **Step 3: Add `/grid` to llms.txt**

In `public/llms.txt`, find the line listing the daily games (alongside `/puzzle` and `/liar`) and add a `/grid` line in the same format, e.g.:

```
- /grid — Immaculate Grid: a daily 3×3 club × club/nationality player-naming puzzle
```

- [ ] **Step 4: Build to validate the sitemap**

Run: `npm run build`
Expected: build succeeds; `/grid` is generated.

- [ ] **Step 5: Commit**

```bash
git add src/app/sitemap.ts public/llms.txt
git commit -m "feat(grid): list /grid in sitemap + llms.txt"
```

---

## Task 11: Full verification

- [ ] **Step 1: Run the whole test suite**

Run: `npx vitest run`
Expected: all tests pass (133 prior + the new `grid.test.ts` cases).

- [ ] **Step 2: Production build**

Run: `npm run build`
Expected: succeeds, no type errors, `/grid` listed as a route.

- [ ] **Step 3: Final manual pass**

`npm run dev` → play `/grid` to completion, share, reload (determinism + persistence), and confirm the nav "Grid" link and the cross-links from `/daily`, `/puzzle`, `/liar` all resolve.

- [ ] **Step 4: (Deploy is user-gated)**

Do not push. The user controls deploys (and the recurring `.github/workflows/indexnow.yml` push-scope snag). Report completion and let the user push/deploy.

---

## Self-Review

**1. Spec coverage**

| Spec requirement | Task |
|---|---|
| 3×3 grid, rows=clubs, cols=clubs/nationalities | Task 4 (`generateGrid`) + Task 7 (render) |
| 9 guesses, each player once, every submission costs a guess | Task 7 (`choose`, `usedKeys`, `MAX_GUESSES`) |
| Date-seeded, same-for-everyone, one attempt/day, persisted | Task 4 (seed) + Task 6 (storage) + Task 7 (`useClientValue`) |
| Data from already-loaded `ClubSeason[]`, no new download | Task 7 (`useDraftStore`) |
| `sl` via narrow cast + missing-`sl` rating fallback | Task 1 (`rarityPoints`) + Task 2 (cast) |
| Every cell ≥2 valid players (solvability) | Task 4 (`minCell`, `cellCount`) |
| Honest-limit copy on the page | Task 7 (footer paragraph) |
| Rarity scoring, total = sum of cell points | Task 1 + Task 7 (`score`) |
| Diacritic-folded autocomplete with hint | Task 5 (`searchPlayers`) + Task 7 |
| Emoji-grid share + 𝕏 post with URL | Task 7 (`shareText`, `openXShare`) |
| `/grid` route, top-nav entry, cross-links, sitemap, llms.txt | Tasks 7, 8, 9, 10 |
| Bottom nav unchanged (5-col, full) | Honoured — no BottomNav edit in any task |

**Noted deviation from spec:** the spec mentioned "Also linked from `/play`". `/play` lists full-**season** game modes, not dailies — adding the Grid there would miscategorise it and break the home page's "all nine game modes" framing. The Grid is instead surfaced via the `/daily`, `/puzzle`, and `/liar` cross-links plus the top nav (which also covers mobile reachability, since `/daily` and `/puzzle` appear in the bottom tab bar). This better serves the spec's intent ("surfaced as the third daily").

**2. Placeholder scan:** No TBD/TODO. The only non-literal edits are Task 10 (sitemap/llms.txt), which depend on the neighbouring entries' exact form — Step 1 there instructs reading the file first and matching the existing pattern, with a concrete fallback snippet.

**3. Type consistency:** `GridIndex`, `GridCol`, `GridClue`, `DailyGrid`, `GenerateOpts`, `Suggestion`, `GridOutcome` are each defined once and used consistently. `rarityPoints(sl, ovr)`, `buildIndex(clubSeasons)`, `cellMatch(index, key, rowSlug, col)`, `cellCount(index, rowSlug, col)`, `generateGrid(index, dateKey, opts)`, `searchPlayers(index, query, limit?)` signatures match every call site in Task 7. The page imports exactly the exported symbols. `GridOutcome.map` (boolean[9]) is produced and consumed consistently in Task 6/7.
