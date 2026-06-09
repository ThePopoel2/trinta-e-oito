// Comprehensive open-data ingest: all big-5 leagues, 1990-2026.
// Wikidata participants (P1923, disambiguated via P3450) + dated memberships (P54) -> club-seasons.
// Resumable: per-club SPARQL results cached on disk; generated.json written incrementally.
// Run: node pipeline/ingest.mjs

import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { sparql, qid } from "./lib/sparql.mjs";
import { primaryPosition } from "./lib/positions.mjs";
import { ratingFromSitelinks, deriveAttDef } from "./lib/rating.mjs";

const OUT = "public/clubs.json";
const CACHE = "pipeline/.cache";

const LEAGUE_QID = {
  "Premier League": "Q9448",
  "La Liga": "Q324867",
  "Serie A": "Q15804",
  Bundesliga: "Q82595",
  "Ligue 1": "Q13394",
};
const LEAGUES = Object.keys(LEAGUE_QID);
const YEARS = [];
for (let y = 1990; y <= 2025; y++) YEARS.push(y);

const GATE = { GK: 1, DEF: 4, MID: 3, FWD: 3 };
const CAPS = { GK: 2, DEF: 6, MID: 6, FWD: 5 };

const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function seasonStr(y) {
  const e = y + 1;
  const sameCentury = Math.floor(y / 100) === Math.floor(e / 100);
  return `${y}–${sameCentury ? String(e % 100).padStart(2, "0") : e}`;
}

function labelCandidates(league, y) {
  const ss = seasonStr(y);
  switch (league) {
    case "Premier League":
      if (y <= 1991) return [`${ss} Football League First Division`];
      if (y <= 2006) return [`${ss} FA Premier League`];
      return [`${ss} Premier League`];
    case "La Liga":
      return [`${ss} La Liga`, `${ss} Primera División`];
    case "Serie A":
      return [`${ss} Serie A`];
    case "Bundesliga":
      return [`${ss} Fußball-Bundesliga`, `${ss} Bundesliga`];
    case "Ligue 1":
      if (y <= 2001) return [`${ss} French Division 1`, `${ss} Division 1 (France)`, `${ss} Ligue 1`];
      return [`${ss} Ligue 1`];
    default:
      return [];
  }
}

function cleanNat(n) {
  if (!n) return "—";
  return n.replace(/^(Kingdom of the|Republic of the|Republic of|Kingdom of|Federal Republic of|People's Republic of|State of)\s+/i, "").replace(/\s+\(.*\)$/, "").trim();
}
function cleanName(label) {
  return label
    .replace(/\b(Club de Fútbol|Calcio|Football Club|Foot-ball Club)\b/gi, "")
    .replace(/\b(18|19|20)\d{2}\b/g, "")
    .replace(/\s+(F\.?C\.?|A\.?F\.?C\.?|S\.?A\.?D\.?|S\.?p\.?A\.?)$/i, "")
    .replace(/^(FC|AFC)\s+/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

async function participants(label, leagueQid) {
  const con = await sparql(`SELECT DISTINCT ?club WHERE { ?s rdfs:label "${label}"@en . ?s wdt:P3450 wd:${leagueQid} . ?s wdt:P1923 ?club . }`);
  if (con.length >= 14 && con.length <= 24) return con.map((r) => qid(r.club.value));
  const unc = await sparql(`SELECT DISTINCT ?club WHERE { ?s rdfs:label "${label}"@en . ?s wdt:P1923 ?club . }`);
  if (unc.length >= 14 && unc.length <= 24) return unc.map((r) => qid(r.club.value));
  return null;
}

function squadQuery(clubQid) {
  return `
SELECT ?player ?playerLabel ?posLabel ?natLabel ?start ?end ?sitelinks WHERE {
  ?player p:P54 ?st . ?st ps:P54 wd:${clubQid} .
  ?player wikibase:sitelinks ?sitelinks .
  OPTIONAL { ?st pq:P580 ?start. } OPTIONAL { ?st pq:P582 ?end. }
  OPTIONAL { ?player wdt:P413 ?pos. } OPTIONAL { ?player wdt:P27 ?nat. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
}

async function clubRows(cq) {
  const p = `${CACHE}/${cq}.json`;
  if (existsSync(p)) {
    try {
      return JSON.parse(readFileSync(p, "utf8"));
    } catch {
      /* corrupt cache entry: refetch below */
    }
  }
  let rows;
  try {
    rows = await sparql(squadQuery(cq));
  } catch (e) {
    console.log(`\n  skip club ${cq}: ${e.message}`);
    return []; // one bad club must not kill the batch
  }
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(p, JSON.stringify(rows));
  return rows;
}

function processMemberships(rows) {
  const players = new Map();
  for (const r of rows) {
    const id = r.player.value;
    if (!players.has(id)) players.set(id, { name: r.playerLabel?.value, pos: new Set(), nat: r.natLabel?.value, sitelinks: Number(r.sitelinks?.value || 0), intervals: [], seen: new Set() });
    const p = players.get(id);
    if (r.posLabel?.value) p.pos.add(r.posLabel.value);
    if (r.natLabel?.value && !p.nat) p.nat = r.natLabel.value;
    if (r.start?.value) {
      const start = r.start.value.slice(0, 10);
      const end = r.end?.value ? r.end.value.slice(0, 10) : null;
      const key = `${start}|${end ?? ""}`;
      if (!p.seen.has(key)) { p.seen.add(key); p.intervals.push({ start, end }); }
    }
  }
  return players;
}

function inSeason(intervals, winStart, winEnd) {
  for (const iv of intervals) {
    const end = iv.end ?? `${Number(iv.start.slice(0, 4)) + 20}${iv.start.slice(4)}`;
    if (iv.start <= winEnd && end >= winStart) return true;
  }
  return false;
}

function buildClubSeason(clubLabel, league, startYear, seasonLabel, players) {
  const winStart = `${startYear}-07-01`;
  const winEnd = `${startYear + 1}-06-30`;
  const cands = [...players.values()].filter((p) => p.name && inSeason(p.intervals, winStart, winEnd));
  const byBucket = { GK: [], DEF: [], MID: [], FWD: [] };
  for (const p of cands) byBucket[primaryPosition([...p.pos])].push(p);
  for (const b of Object.keys(byBucket)) byBucket[b].sort((a, c) => c.sitelinks - a.sitelinks);
  const chosen = [];
  for (const b of Object.keys(CAPS)) chosen.push(...byBucket[b].slice(0, CAPS[b]).map((p) => ({ ...p, bucket: b })));
  const counts = chosen.reduce((m, p) => ((m[p.bucket] = (m[p.bucket] || 0) + 1), m), {});
  for (const b of Object.keys(GATE)) if ((counts[b] || 0) < GATE[b]) return null;

  const name = cleanName(clubLabel);
  const id = `${slug(name)}-${seasonLabel}`;
  const out = chosen.map((p, i) => {
    const ovr = ratingFromSitelinks(p.sitelinks, league);
    const { att, def } = deriveAttDef(p.bucket, ovr);
    return { id: `${id}-${slug(p.name)}-${i}`, name: p.name, position: p.bucket, nationality: cleanNat(p.nat), rating: { ovr, att, def }, sl: p.sitelinks };
  });
  return { id, clubName: name, seasonLabel, era: Math.floor(startYear / 10) * 10, finalPosition: 0, league, players: out, source: "wikidata" };
}

async function labelsFor(qids) {
  const out = new Map();
  for (let i = 0; i < qids.length; i += 200) {
    const chunk = qids.slice(i, i + 200);
    const rows = await sparql(`SELECT ?c ?cLabel WHERE { VALUES ?c { ${chunk.map((q) => "wd:" + q).join(" ")} } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`);
    for (const r of rows) out.set(qid(r.c.value), r.cLabel.value);
  }
  return out;
}

async function main() {
  // 1) participants for every league-season
  const seasonClubs = [];
  for (const league of LEAGUES) {
    for (const y of YEARS) {
      let clubs = null,
        used = null;
      for (const label of labelCandidates(league, y)) {
        clubs = await participants(label, LEAGUE_QID[league]);
        if (clubs) { used = label; break; }
      }
      if (clubs) {
        seasonClubs.push({ league, startYear: y, seasonLabel: seasonStr(y).replace("–", "-"), clubs });
        console.log(`OK  ${used}: ${clubs.length}`);
      } else {
        console.log(`--  ${league} ${seasonStr(y)}: no usable participants`);
      }
    }
  }

  const needed = [...new Set(seasonClubs.flatMap((s) => s.clubs))];
  console.log(`\n${seasonClubs.length} league-seasons resolved; ${needed.length} distinct clubs to fetch\n`);

  // 2) club labels
  const labels = await labelsFor(needed);

  // 3) memberships (cached) + 4) build, writing incrementally
  const byId = existsSync(OUT) ? new Map(JSON.parse(readFileSync(OUT, "utf8")).map((c) => [c.id, c])) : new Map();
  const memo = new Map();
  let done = 0;
  for (const sc of seasonClubs) {
    for (const cq of sc.clubs) {
      try {
        if (!memo.has(cq)) memo.set(cq, processMemberships(await clubRows(cq)));
        const cs = buildClubSeason(labels.get(cq) || cq, sc.league, sc.startYear, sc.seasonLabel, memo.get(cq));
        if (cs) byId.set(cs.id, cs);
      } catch (e) {
        console.log(`\n  err club ${cq}: ${e.message}`);
      }
    }
    done++;
    if (done % 5 === 0 || done === seasonClubs.length) {
      writeFileSync(OUT, JSON.stringify([...byId.values()], null, 0));
      process.stdout.write(`\r  built ${byId.size} club-seasons (${done}/${seasonClubs.length} league-seasons)`);
    }
  }
  console.log(`\n\nDONE: ${byId.size} total club-seasons written to ${OUT}`);
}

main().catch((e) => {
  console.error("FAILED:", e);
  process.exit(1);
});
