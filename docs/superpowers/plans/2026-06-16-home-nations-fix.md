# Home-Nations Nationality Fix — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the wrong `"United Kingdom"` nationality on 1,298 British players with their real football nation (England/Scotland/Wales/Northern Ireland, or Ireland), so the data, `/nations` pages, Grid columns, chips, and flags are correct.

**Architecture:** A pure, unit-tested resolver module (`pipeline/lib/nationality.mjs`) holds the nation-normalisation, fallback-ladder, name-map, and clubs-rewrite logic. A run-once CLI (`pipeline/fix-nationalities.mjs`) reads each British player's Wikidata QID from the existing pipeline caches, batch-resolves the sporting nation (P1532, with a P19→P131* birthplace fallback) over the network, and rewrites `public/clubs.json`. The ingest query is patched for future crawls, and `flags.ts` gains subdivision-flag emojis. The `/nations` pages, sitemap, and Grid are data-driven and correct themselves with no template changes.

**Tech Stack:** Node ESM (`.mjs`) pipeline, Wikidata SPARQL via `pipeline/lib/sparql.mjs`, Vitest (runs `src/**/*.test.ts` and `pipeline/**/*.test.mjs`), TypeScript for `src/lib/flags.ts`.

**Spec:** `docs/superpowers/specs/2026-06-16-home-nations-fix-design.md`

**Run tests:** `npx vitest run` · **Run the backfill:** `NODE_OPTIONS=--dns-result-order=ipv4first node pipeline/fix-nationalities.mjs`

---

## File Structure

| File | Responsibility |
|------|----------------|
| `pipeline/lib/nationality.mjs` (new) | Pure: `normalizeNation`, `chooseNation`, `buildNameMap`, `applyToClubs`. No I/O, no network, safe to import in tests. |
| `pipeline/lib/nationality.test.mjs` (new) | Unit tests for the pure module. |
| `pipeline/fix-nationalities.mjs` (new) | Run-once CLI: collect British QIDs from caches, batch SPARQL (P1532 + birthplace), compose the name→nation map, rewrite `public/clubs.json`, print a summary. |
| `pipeline/ingest.mjs` (edit) | `squadQuery` prefers `P1532` over `P27` for future crawls. |
| `src/lib/flags.ts` (edit) | `SPECIAL` subdivision-flag map (England/Scotland/Wales emoji, Northern Ireland → none). |
| `src/lib/flags.test.ts` (new) | Flag-emoji assertions. |
| `public/clubs.json` (regenerated) | Corrected nationalities (written by the CLI in Task 5). |

**Pipeline facts the code relies on (verified):**
- `sparql(query)` (from `pipeline/lib/sparql.mjs`) returns `json.results.bindings`; `qid(uri)` returns the trailing `Q…`.
- Club caches are top-level files `pipeline/.cache/Q<digits>.json`, each an array of raw SPARQL rows; a British row has `r.natLabel.value === "United Kingdom"`, with `r.player.value` (entity URI), `r.playerLabel.value` (name), `r.sitelinks.value`. Subdirectories `pipeline/.cache/{fd,wiki,nat}/` must be skipped.
- `public/clubs.json` is generated-only; player `name` equals the Wikidata label, so a `name → nation` join is exact. Curated `src/data/realClubs.ts` contains zero `"United Kingdom"` (no action there).
- `pipeline/.cache/` is gitignored, so `pipeline/.cache/nat/` needs no gitignore change.
- Home-nation QIDs: England `Q21`, Scotland `Q22`, Wales `Q25`, Northern Ireland `Q26`, Republic of Ireland `Q27` (English label "Republic of Ireland", normalised to `"Ireland"` to match existing data).

---

## Task 1: Pure resolver module

**Files:**
- Create: `pipeline/lib/nationality.mjs`
- Test: `pipeline/lib/nationality.test.mjs`

- [ ] **Step 1: Write the failing test**

Create `pipeline/lib/nationality.test.mjs`:

```js
import { describe, it, expect } from "vitest";
import { normalizeNation, chooseNation, buildNameMap, applyToClubs } from "./nationality.mjs";

describe("normalizeNation", () => {
  it("passes the four home nations through", () => {
    expect(normalizeNation("England")).toBe("England");
    expect(normalizeNation("Scotland")).toBe("Scotland");
    expect(normalizeNation("Wales")).toBe("Wales");
    expect(normalizeNation("Northern Ireland")).toBe("Northern Ireland");
  });
  it("normalises Republic of Ireland to Ireland", () => {
    expect(normalizeNation("Republic of Ireland")).toBe("Ireland");
    expect(normalizeNation("Ireland")).toBe("Ireland");
  });
  it("rejects implausible values for a UK-bucketed footballer", () => {
    expect(normalizeNation("France")).toBeNull();
    expect(normalizeNation("United Kingdom")).toBeNull();
    expect(normalizeNation("")).toBeNull();
    expect(normalizeNation(undefined)).toBeNull();
  });
});

describe("chooseNation (fallback ladder)", () => {
  it("prefers a home/Ireland value from the sport list", () => {
    expect(chooseNation({ sport: ["England"], birthHome: null, override: null })).toBe("England");
    expect(chooseNation({ sport: ["France", "Scotland"], birthHome: null, override: null })).toBe("Scotland");
  });
  it("falls back to birthplace home nation when sport has none", () => {
    expect(chooseNation({ sport: [], birthHome: "Wales", override: null })).toBe("Wales");
    expect(chooseNation({ sport: ["France"], birthHome: "Scotland", override: null })).toBe("Scotland");
  });
  it("falls back to a curated override last", () => {
    expect(chooseNation({ sport: [], birthHome: null, override: "Northern Ireland" })).toBe("Northern Ireland");
  });
  it("returns null when nothing resolves (leave as United Kingdom)", () => {
    expect(chooseNation({ sport: [], birthHome: null, override: null })).toBeNull();
    expect(chooseNation({ sport: ["France"], birthHome: null, override: null })).toBeNull();
  });
});

describe("buildNameMap", () => {
  it("maps name -> nation and skips unresolved", () => {
    const m = buildNameMap([
      { name: "Gary Speed", nation: "Wales", sitelinks: 40 },
      { name: "Nobody", nation: null, sitelinks: 5 },
    ]);
    expect(m.get("Gary Speed")).toBe("Wales");
    expect(m.has("Nobody")).toBe(false);
  });
  it("resolves a same-name collision by highest sitelinks", () => {
    const m = buildNameMap([
      { name: "John Smith", nation: "England", sitelinks: 10 },
      { name: "John Smith", nation: "Scotland", sitelinks: 60 },
    ]);
    expect(m.get("John Smith")).toBe("Scotland");
  });
});

describe("applyToClubs", () => {
  const clubs = [
    { players: [
      { name: "Gary Speed", nationality: "United Kingdom" },
      { name: "Zinedine Zidane", nationality: "France" },
      { name: "Mystery Brit", nationality: "United Kingdom" },
    ] },
  ];
  const map = new Map([["Gary Speed", "Wales"]]);
  const res = applyToClubs(clubs, map);
  it("rewrites resolved UK players only", () => {
    expect(clubs[0].players[0].nationality).toBe("Wales");
    expect(clubs[0].players[1].nationality).toBe("France"); // untouched
    expect(clubs[0].players[2].nationality).toBe("United Kingdom"); // unresolved, left
  });
  it("reports counts and never drops rows", () => {
    expect(res.changed).toBe(1);
    expect(res.residual).toBe(1);
    expect(res.perNation).toEqual({ Wales: 1 });
    const total = clubs.reduce((n, c) => n + c.players.length, 0);
    expect(total).toBe(3);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run pipeline/lib/nationality.test.mjs`
Expected: FAIL — module/exports not found.

- [ ] **Step 3: Write minimal implementation**

Create `pipeline/lib/nationality.mjs`:

```js
/** Pure helpers for the home-nations nationality fix. No I/O, no network. */

const HOME = new Set(["England", "Scotland", "Wales", "Northern Ireland"]);

/** Normalise a Wikidata P1532 / birthplace label to a dataset bucket name.
 *  Returns the home nation, "Ireland", or null when implausible for a
 *  UK-bucketed footballer (so the caller leaves the player as "United Kingdom"). */
export function normalizeNation(label) {
  if (!label) return null;
  if (label === "Republic of Ireland" || label === "Ireland") return "Ireland";
  return HOME.has(label) ? label : null;
}

/** The fallback ladder: sport nation (P1532) -> birthplace home nation -> curated override. */
export function chooseNation({ sport = [], birthHome = null, override = null }) {
  for (const l of sport) {
    const n = normalizeNation(l);
    if (n) return n;
  }
  if (birthHome) {
    const n = normalizeNation(birthHome);
    if (n) return n;
  }
  if (override) {
    const n = normalizeNation(override);
    if (n) return n;
  }
  return null;
}

/** name -> nation, skipping unresolved; same-name collisions resolved by max sitelinks. */
export function buildNameMap(resolved) {
  const map = new Map();
  const best = new Map();
  for (const r of resolved) {
    if (!r.nation) continue;
    const prev = best.get(r.name);
    if (!prev || (r.sitelinks ?? 0) > (prev.sitelinks ?? 0)) {
      map.set(r.name, r.nation);
      best.set(r.name, r);
    }
  }
  return map;
}

/** Rewrite "United Kingdom" players in place using name->nation. Never drops rows. */
export function applyToClubs(clubs, nameToNation) {
  let changed = 0;
  let residual = 0;
  const perNation = {};
  for (const cs of clubs) {
    for (const p of cs.players) {
      if (p.nationality !== "United Kingdom") continue;
      const nat = nameToNation.get(p.name);
      if (nat) {
        p.nationality = nat;
        changed++;
        perNation[nat] = (perNation[nat] || 0) + 1;
      } else {
        residual++;
      }
    }
  }
  return { clubs, changed, residual, perNation };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run pipeline/lib/nationality.test.mjs`
Expected: PASS (all describes green).

- [ ] **Step 5: Commit**

```bash
git add pipeline/lib/nationality.mjs pipeline/lib/nationality.test.mjs
git commit -m "feat(pipeline): pure home-nations resolver helpers"
```

---

## Task 2: Subdivision flags

**Files:**
- Modify: `src/lib/flags.ts`
- Test: `src/lib/flags.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/lib/flags.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { flagOf } from "./flags";

describe("flagOf", () => {
  it("returns subdivision flag emoji for the home nations", () => {
    expect(flagOf("England")).toBe("\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}");
    expect(flagOf("Scotland")).toBe("\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}");
    expect(flagOf("Wales")).toBe("\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}");
  });
  it("renders no flag for Northern Ireland (no Unicode emoji exists)", () => {
    expect(flagOf("Northern Ireland")).toBe("");
  });
  it("keeps the UK flag for any residual United Kingdom", () => {
    expect(flagOf("United Kingdom")).toBe("🇬🇧");
  });
  it("leaves ordinary nationalities unchanged", () => {
    expect(flagOf("Brazil")).toBe("🇧🇷");
    expect(flagOf("Ireland")).toBe("🇮🇪");
    expect(flagOf(undefined)).toBe("");
    expect(flagOf("Atlantis")).toBe("");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/flags.test.ts`
Expected: FAIL — `flagOf("England")` currently returns `""` (England absent from ISO).

- [ ] **Step 3: Implement**

In `src/lib/flags.ts`: (a) remove the `Wales: "GB"` entry from the `ISO` map (it would shadow the subdivision flag; `SPECIAL` owns Wales now). Leave `"United Kingdom": "GB"`. (b) Add the `SPECIAL` map and check it first in `flagOf`. Replace the `flagOf` function with:

```ts
/** Tag-sequence emoji for a GB subdivision, e.g. "gbeng" -> 🏴󠁧󠁢󠁥󠁮󠁧󠁿. */
const subdivisionFlag = (code: string): string =>
  String.fromCodePoint(0x1f3f4, ...[...code].map((c) => 0xe0000 + c.charCodeAt(0)), 0xe007f);

/** Nationalities whose flag isn't a 2-letter regional-indicator pair. */
const SPECIAL: Record<string, string> = {
  England: subdivisionFlag("gbeng"),
  Scotland: subdivisionFlag("gbsct"),
  Wales: subdivisionFlag("gbwls"),
  "Northern Ireland": "", // no Unicode emoji flag exists; render nothing
};

/** Unicode flag emoji for a nationality string; "" when unknown/defunct. */
export function flagOf(nationality: string | undefined): string {
  if (!nationality) return "";
  if (nationality in SPECIAL) return SPECIAL[nationality];
  const iso = ISO[nationality];
  if (!iso) return "";
  return String.fromCodePoint(...[...iso].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}
```

(Place `subdivisionFlag` and `SPECIAL` above `flagOf`. Keep the existing `ISO` object otherwise intact.)

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/flags.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/flags.ts src/lib/flags.test.ts
git commit -m "feat(flags): England/Scotland/Wales subdivision flag emojis"
```

---

## Task 3: Ingest query prefers P1532 (future crawls)

**Files:**
- Modify: `pipeline/ingest.mjs` (the `squadQuery` function, ~line 160-171)

- [ ] **Step 1: Apply the change**

In `pipeline/ingest.mjs`, find this line inside `squadQuery`:

```js
  OPTIONAL { ?player wdt:P413 ?pos. } OPTIONAL { ?player wdt:P27 ?nat. }
```

Replace it with (prefer country-for-sport, fall back to citizenship):

```js
  OPTIONAL { ?player wdt:P413 ?pos. }
  OPTIONAL { ?player wdt:P1532 ?natSport. }
  OPTIONAL { ?player wdt:P27 ?natCit. }
  BIND(COALESCE(?natSport, ?natCit) AS ?nat)
```

The `SELECT` already projects `?natLabel`, and the `wikibase:label` service auto-labels the bound `?nat` entity, so no other change is needed. `processMemberships` keeps reading `r.natLabel.value`.

- [ ] **Step 2: Verify it parses**

Run: `node -e "import('./pipeline/ingest.mjs').then(()=>console.log('ingest.mjs imports OK')).catch(e=>{console.error(e);process.exit(1)})"`
Expected: prints `ingest.mjs imports OK` (module loads; no syntax error). It will NOT run a crawl on import.

- [ ] **Step 3: Commit**

```bash
git add pipeline/ingest.mjs
git commit -m "fix(pipeline): ingest prefers P1532 country-for-sport over P27"
```

---

## Task 4: The backfill CLI

**Files:**
- Create: `pipeline/fix-nationalities.mjs`

This is I/O orchestration (filesystem + network), verified by running it in Task 5 rather than a unit test. It imports the pure, already-tested helpers from Task 1.

- [ ] **Step 1: Write the CLI**

Create `pipeline/fix-nationalities.mjs`:

```js
// Run-once backfill: split "United Kingdom" into the real football nation.
// Reads player QIDs from the existing club caches, resolves P1532 (country for
// sport) with a P19->P131* birthplace fallback, and rewrites public/clubs.json.
// Resumable: SPARQL results are cached under pipeline/.cache/nat/.
//   NODE_OPTIONS=--dns-result-order=ipv4first node pipeline/fix-nationalities.mjs

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { sparql, qid } from "./lib/sparql.mjs";
import { chooseNation, buildNameMap, applyToClubs } from "./lib/nationality.mjs";

const CACHE = "pipeline/.cache";
const NAT = `${CACHE}/nat`;
const CLUBS = "public/clubs.json";
const HOME_QIDS = ["Q21", "Q22", "Q25", "Q26"]; // England, Scotland, Wales, Northern Ireland

// Curated overrides for any famous unresolved names (filled after the first dry run).
const OVERRIDES = {};

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
function cachedJson(path, compute) {
  if (existsSync(path)) return Promise.resolve(readJson(path));
  return compute().then((v) => {
    mkdirSync(NAT, { recursive: true });
    writeFileSync(path, JSON.stringify(v));
    return v;
  });
}

/** Collect distinct British players from the top-level club caches. */
function collectBritish() {
  const byQid = new Map(); // qid -> { qid, name, sitelinks }
  for (const f of readdirSync(CACHE)) {
    if (!/^Q\d+\.json$/.test(f)) continue; // skip nat/ wiki/ fd/ subdirs
    let rows;
    try { rows = readJson(`${CACHE}/${f}`); } catch { continue; }
    for (const r of rows) {
      if (r.natLabel?.value !== "United Kingdom" || !r.player?.value) continue;
      const id = qid(r.player.value);
      const sitelinks = Number(r.sitelinks?.value || 0);
      const name = r.playerLabel?.value;
      const prev = byQid.get(id);
      if (!prev || sitelinks > prev.sitelinks) byQid.set(id, { qid: id, name, sitelinks });
    }
  }
  return [...byQid.values()];
}

const chunk = (arr, n) => { const o = []; for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n)); return o; };
const values = (qids) => qids.map((q) => `wd:${q}`).join(" ");

/** qid -> [sport-nation labels] via P1532. */
async function resolveSport(qids) {
  return cachedJson(`${NAT}/p1532.json`, async () => {
    const out = {};
    for (const part of chunk(qids, 100)) {
      const rows = await sparql(
        `SELECT ?p ?natLabel WHERE { VALUES ?p { ${values(part)} } ?p wdt:P1532 ?nat .
         SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`
      );
      for (const r of rows) {
        const id = qid(r.p.value);
        (out[id] ??= []).push(r.natLabel?.value);
      }
    }
    return out;
  });
}

/** qid -> home nation via birthplace P19 -> P131* in {England,Scotland,Wales,NI}. */
async function resolveBirth(qids) {
  return cachedJson(`${NAT}/birth.json`, async () => {
    const out = {};
    for (const part of chunk(qids, 80)) {
      const rows = await sparql(
        `SELECT ?p ?homeLabel WHERE { VALUES ?p { ${values(part)} }
         ?p wdt:P19 ?bp . ?bp wdt:P131* ?home . VALUES ?home { ${values(HOME_QIDS)} }
         SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`
      );
      for (const r of rows) out[qid(r.p.value)] ??= r.homeLabel?.value;
    }
    return out;
  });
}

async function main() {
  const brits = collectBritish();
  console.log(`British players in caches: ${brits.length}`);
  const allQids = brits.map((b) => b.qid);

  const sport = await resolveSport(allQids);
  // residual = no usable sport value yet (resolve cheaply with chooseNation sport-only)
  const residualQids = brits
    .filter((b) => !chooseNation({ sport: sport[b.qid] || [] }))
    .map((b) => b.qid);
  console.log(`Unresolved after P1532: ${residualQids.length} -> birthplace fallback`);
  const birth = residualQids.length ? await resolveBirth(residualQids) : {};

  const resolved = brits.map((b) => ({
    name: b.name,
    sitelinks: b.sitelinks,
    nation: chooseNation({
      sport: sport[b.qid] || [],
      birthHome: birth[b.qid] || null,
      override: OVERRIDES[b.name] || null,
    }),
  }));

  const nameToNation = buildNameMap(resolved);
  const clubs = readJson(CLUBS);
  const before = clubs.reduce((n, c) => n + c.players.length, 0);
  const { changed, residual, perNation } = applyToClubs(clubs, nameToNation);
  const after = clubs.reduce((n, c) => n + c.players.length, 0);

  if (after !== before) throw new Error(`row count changed ${before} -> ${after}`);
  writeFileSync(CLUBS, JSON.stringify(clubs));

  console.log(`\nRewrote ${changed} rows. Residual "United Kingdom": ${residual}.`);
  console.log("Per nation:", JSON.stringify(perNation));
  const stillUk = resolved.filter((r) => !r.nation).map((r) => r.name);
  if (stillUk.length) console.log(`Unresolved names (left as UK): ${[...new Set(stillUk)].slice(0, 40).join(", ")}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
```

- [ ] **Step 2: Verify it parses (no run yet)**

Run: `node --check pipeline/fix-nationalities.mjs`
Expected: no output, exit 0 (syntax valid).

- [ ] **Step 3: Commit**

```bash
git add pipeline/fix-nationalities.mjs
git commit -m "feat(pipeline): home-nations backfill CLI"
```

---

## Task 5: Run the backfill + validate the data

**Files:**
- Regenerates: `public/clubs.json`

- [ ] **Step 1: Run the backfill**

Run: `NODE_OPTIONS=--dns-result-order=ipv4first node pipeline/fix-nationalities.mjs`
Expected: prints `British players in caches: ~1298`, an `Unresolved after P1532` count, then `Rewrote ~6700 rows. Residual "United Kingdom": <N>`, and a `Per nation` line dominated by England with Scotland/Wales/Northern Ireland present. (If WDQS rate-limits or the IPv6 path drops, re-run — the `nat/` cache makes it resume.)

- [ ] **Step 2: Validate the rewritten data**

Run:
```bash
node -e '
const d=require("./public/clubs.json");
const c={};let rows=0;
for(const cs of d)for(const p of cs.players){rows++;c[p.nationality]=(c[p.nationality]||0)+1;}
const want=["England","Scotland","Wales","Northern Ireland","Ireland","United Kingdom"];
console.log("rows:",rows);
for(const w of want)console.log("  ",w,c[w]||0);
const find=n=>{for(const cs of d)for(const p of cs.players)if(p.name===n)return p.nationality;return"(absent)";};
for(const n of ["Gary Speed","Gordon Strachan","Gary McAllister","John McClelland","David Batty"])console.log("  spot",n,"->",find(n));
'
```
Expected: `rows: 80186` (unchanged); England large (~1000s of rows), Scotland/Wales/Northern Ireland each > 25; `United Kingdom` near 0 (below 25); spot-checks: Gary Speed→Wales, Gordon Strachan→Scotland, Gary McAllister→Scotland, John McClelland→Northern Ireland, David Batty→England.

- [ ] **Step 3: If any famous name is still "United Kingdom"**

If Step 1 printed notable unresolved names, add them to the `OVERRIDES` object in `pipeline/fix-nationalities.mjs` (e.g. `"Some Name": "Scotland"`), delete `pipeline/.cache/nat/` only if you changed a SPARQL query (not needed for overrides), re-run Step 1, re-check Step 2. Skip if residual is already negligible.

- [ ] **Step 4: Re-run the data audit and the app test suite**

Run: `node pipeline/audit.mjs`
Expected: no new coverage holes versus before (nationality split doesn't change squad coverage).

Run: `npx vitest run`
Expected: all tests pass — including `src/lib/grid.test.ts` (Grid generation unaffected by the relabel) and the new `nationality`/`flags` tests.

- [ ] **Step 5: Commit the corrected data**

```bash
git add public/clubs.json
git commit -m "data: split United Kingdom into England/Scotland/Wales/Northern Ireland"
```

---

## Task 6: Build + Grid-solvability re-verification

- [ ] **Step 1: Confirm the Grid still solves every day on the corrected data**

The Grid's nationality columns now include the home nations. Re-verify solvability with a throwaway check (do NOT commit it):

```bash
cat > /tmp/grid-check.mjs <<'EOF'
import { readFileSync } from "node:fs";
import { buildIndex, generateGrid, gridSolvable } from "./src/lib/grid.ts";
import { todayKey } from "./src/engine/index.ts";
const clubs = JSON.parse(readFileSync("public/clubs.json","utf8"));
const idx = buildIndex(clubs);
let ok=0, bad=[];
for (let m=0;m<12;m++) for (let day=1;day<=28;day++){ const k=`2026-${String(m+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`; const g=generateGrid(idx,k); (gridSolvable(idx,g)?ok++:bad.push(k)); }
console.log("solvable:",ok,"unsolvable:",bad.length, bad.slice(0,5));
EOF
npx tsx /tmp/grid-check.mjs; rm -f /tmp/grid-check.mjs
```
Expected: `solvable: 336 unsolvable: 0`. (If `tsx` is unavailable, the `src/lib/grid.test.ts` suite from Task 5 already guards generation; this is extra confidence on real data.)

- [ ] **Step 2: Production build**

Run: `npm run build`
Expected: succeeds. `/nations/england`, `/nations/scotland`, `/nations/wales`, `/nations/northern-ireland` are generated (they appear because `nations()` now returns them); the sitemap includes them.

- [ ] **Step 3: Confirm the new nation pages exist in the build output**

Run: `npx next build` already ran; inspect that the four routes generated, e.g.:
```bash
node -e 'const {nations}=require("./src/lib/clubdata.ts"); ' 2>/dev/null || echo "skip (TS require)"; \
grep -rl "northern-ireland\|/nations/scotland" .next/server/app/nations 2>/dev/null | head || echo "verify via the running app instead"
```
Expected: the four home-nation pages are present in the build (or verify by visiting `/nations` after `npm run start`). This is confirmation only; no commit.

- [ ] **Step 4: Final commit (if any uncommitted verification tweaks)**

```bash
git status --porcelain
```
Expected: clean (everything already committed in Tasks 1-5). Do not push; the user controls deploy.

---

## Self-Review

**1. Spec coverage**

| Spec requirement | Task |
|---|---|
| Backfill resolver from cached QIDs | Task 4 (`collectBritish`, `resolveSport`) |
| P1532 primary, P19→P131* fallback, leave-UK, overrides | Task 1 (`chooseNation`) + Task 4 (`resolveBirth`, `OVERRIDES`) |
| Normalise Republic of Ireland → Ireland | Task 1 (`normalizeNation`) |
| Same-name collision by sitelinks | Task 1 (`buildNameMap`) |
| Rewrite clubs.json, never drop rows | Task 1 (`applyToClubs`) + Task 4 (row-count guard) + Task 5 (validation) |
| Ingest prefers P1532 for future crawls | Task 3 |
| Subdivision flags (Eng/Sco/Wal emoji, NI none, UK residual) | Task 2 |
| `/nations` pages + Grid + sitemap auto-correct | Task 6 (verify; no template change by design) |
| Validation: UK→~0, four nations present, rows unchanged, spot-checks, audit, Grid solvable | Task 5 + Task 6 |
| Curated `realClubs.ts` check | Verified zero `"United Kingdom"`; no task needed (noted in File Structure) |

**2. Placeholder scan:** No TBD/TODO. `OVERRIDES` is intentionally empty until the first run reveals (if any) famous residuals — Task 5 Step 3 owns filling it, and an empty override is valid (the ladder simply skips it).

**3. Type/name consistency:** `normalizeNation`, `chooseNation({sport,birthHome,override})`, `buildNameMap([{name,nation,sitelinks}])`, `applyToClubs(clubs, nameToNation) -> {changed,residual,perNation}` are defined in Task 1 and used with identical shapes in Task 4. `flagOf` signature unchanged. SPARQL rows use `r.p.value` / `r.natLabel.value` / `r.homeLabel.value` consistently with `qid()`. Home-nation QIDs (Q21/Q22/Q25/Q26) consistent between `resolveBirth` and the spec.
