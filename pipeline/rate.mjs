// v5 cohort rating pass. Reconstructs each player's raw per-season stats from
// the warm caches (statsForTitle, defenseFor), builds cohorts, rates everyone,
// and writes rating.{ovr,att,def} into public/clubs.json. Caches the
// reconstructed records to pipeline/.cache/seasons.json so calibration re-runs
// are instant (pass --rebuild to re-reconstruct after a crawl).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { statsForTitle } from "./lib/wikistats.mjs";
import { defenseFor } from "./lib/defense.mjs";
import { buildCohorts, rateCohort, deriveAttDef } from "./lib/rating.mjs";
import { STAR_PEAKS } from "./lib/stars.mjs";

const OUT = "public/clubs.json";
const SEASONS = "pipeline/.cache/seasons.json";
const LEAGUE_GAMES = { "Premier League": 38, "La Liga": 38, "Serie A": 38, Bundesliga: 34, "Ligue 1": 38, "J1 League": 34 };
const fold = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

async function reconstruct(data) {
  const out = [];
  const defCache = new Map();
  for (const cs of data) {
    const dkey = `${cs.league}|${cs.seasonLabel}`;
    if (!defCache.has(dkey)) defCache.set(dkey, await defenseFor(cs.league, cs.seasonLabel));
    const td = defCache.get(dkey).get(cs.clubName) ?? null;
    const defense = td ? { cleanSheetRate: td.cleanSheets / td.matches, goalsConcededPerGame: td.goalsConceded / td.matches, tablePosition: td.tablePosition, tableSize: td.tableSize } : null;
    for (const p of cs.players) {
      const rows = await statsForTitle(p.name);
      const r = rows.find((x) => x.season === cs.seasonLabel && fold(x.club) === fold(cs.clubName));
      // Guard parser misreads: a real rated season has >=5 apps; fewer (often a
      // mis-grabbed column like apps=1,goals=34) is unreliable -> treat as no
      // season stat (falls to the fame/anchor path) rather than tanking availability.
      const apps = r?.apps != null && r.apps >= 5 ? r.apps : null;
      const goals = apps != null ? (r?.goals ?? null) : null;
      // NB: minutes/assists/cleanSheets are always null today — the current
      // Wikipedia parser only emits apps+goals. These fields are wired through
      // for Phase 2 (Component A: header-mapped extraction) with no model change.
      out.push({
        id: p.id, position: p.position, role: p.r, league: cs.league, season: cs.seasonLabel,
        apps, minutes: apps != null ? (r?.minutes ?? null) : null, goals,
        assists: apps != null ? (r?.assists ?? null) : null, cleanSheets: apps != null ? (r?.cleanSheets ?? null) : null,
        teamCleanSheetRate: defense?.cleanSheetRate ?? null,
        age: p.a ?? null, sitelinks: p.sl ?? 0, leagueGames: LEAGUE_GAMES[cs.league] ?? 38,
        defense, peak: STAR_PEAKS[p.name] ?? null,
      });
    }
  }
  return out;
}

const data = JSON.parse(readFileSync(OUT, "utf8"));
let seasons;
if (existsSync(SEASONS) && !process.argv.includes("--rebuild")) {
  // Fast path for calibration. NOTE: run with --rebuild after any crawl/ingest —
  // a stale seasons.json misses newly-added players (they keep their old rating).
  seasons = JSON.parse(readFileSync(SEASONS, "utf8"));
} else {
  console.log("reconstructing raw season stats from caches…");
  seasons = await reconstruct(data);
  writeFileSync(SEASONS, JSON.stringify(seasons));
}

const cohorts = buildCohorts(seasons);
const byId = new Map(seasons.map((s) => [s.id, s]));
let n = 0;
for (const cs of data) for (const p of cs.players) {
  const input = byId.get(p.id);
  if (!input) continue;
  const { ovr } = rateCohort(input, cohorts);
  const a = deriveAttDef(p.position, ovr);
  p.rating = { ovr, att: a.att, def: a.def };
  n++;
}
writeFileSync(OUT, JSON.stringify(data, null, 0));

const ov = data.flatMap((c) => c.players.map((p) => p.rating?.ovr)).filter((x) => x != null).sort((a, b) => b - a);
const at = (q) => ov[Math.floor(ov.length * q)];
console.log(`v5-rated ${n} players across ${data.length} club-seasons`);
console.log(`dist: max ${ov[0]} p99 ${at(0.01)} p90 ${at(0.1)} median ${at(0.5)} avg ${(ov.reduce((a, b) => a + b, 0) / ov.length).toFixed(1)}`);
console.log(`%>=85: ${(100 * ov.filter((x) => x >= 85).length / ov.length).toFixed(1)}  %<=60: ${(100 * ov.filter((x) => x <= 60).length / ov.length).toFixed(1)}`);
