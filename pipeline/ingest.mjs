// Open-data ingest: Wikidata participants (P1923) + dated memberships (P54) -> club-seasons.
// Run: node pipeline/ingest.mjs            (uses the default season set below)
// Writes/merges into src/data/generated.json (array of ClubSeason in the app's format).

import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { sparql, qid } from "./lib/sparql.mjs";
import { primaryPosition } from "./lib/positions.mjs";
import { ratingFromSitelinks, deriveAttDef } from "./lib/rating.mjs";

const OUT = "src/data/generated.json";

// First wave: a spread across leagues + eras to prove comprehensiveness (every club, not just legends).
const SEASONS = [
  { league: "Premier League", label: "2015–16 Premier League", startYear: 2015, seasonLabel: "2015-16" },
  { league: "Premier League", label: "2005–06 FA Premier League", startYear: 2005, seasonLabel: "2005-06" },
  { league: "La Liga", label: "2015–16 La Liga", startYear: 2015, seasonLabel: "2015-16" },
  { league: "La Liga", label: "2003–04 La Liga", startYear: 2003, seasonLabel: "2003-04" },
  { league: "Serie A", label: "1996–97 Serie A", startYear: 1996, seasonLabel: "1996-97" },
  { league: "Serie A", label: "2018–19 Serie A", startYear: 2018, seasonLabel: "2018-19" },
  { league: "Bundesliga", label: "2012–13 Fußball-Bundesliga", startYear: 2012, seasonLabel: "2012-13" },
];

const GATE = { GK: 1, DEF: 4, MID: 3, FWD: 3 };
const CAPS = { GK: 3, DEF: 7, MID: 7, FWD: 6 };

const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function cleanNat(n) {
  if (!n) return "—";
  return n
    .replace(/^(Kingdom of the|Republic of the|Republic of|Kingdom of|Federal Republic of|People's Republic of|State of)\s+/i, "")
    .replace(/\s+\(.*\)$/, "")
    .trim();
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

function participantsQuery(label) {
  return `SELECT ?club WHERE { ?s rdfs:label "${label}"@en . ?s wdt:P1923 ?club . }`;
}

function squadQuery(clubQid) {
  return `
SELECT ?player ?playerLabel ?posLabel ?natLabel ?start ?end ?sitelinks WHERE {
  ?player p:P54 ?st .
  ?st ps:P54 wd:${clubQid} .
  ?player wikibase:sitelinks ?sitelinks .
  OPTIONAL { ?st pq:P580 ?start. }
  OPTIONAL { ?st pq:P582 ?end. }
  OPTIONAL { ?player wdt:P413 ?pos. }
  OPTIONAL { ?player wdt:P27 ?nat. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
}

function processMemberships(rows) {
  const players = new Map();
  for (const r of rows) {
    const id = r.player.value;
    if (!players.has(id))
      players.set(id, { name: r.playerLabel?.value, pos: new Set(), nat: r.natLabel?.value, sitelinks: Number(r.sitelinks?.value || 0), intervals: [], seen: new Set() });
    const p = players.get(id);
    if (r.posLabel?.value) p.pos.add(r.posLabel.value);
    if (r.natLabel?.value && !p.nat) p.nat = r.natLabel.value;
    if (r.start?.value) {
      const start = r.start.value.slice(0, 10);
      const end = r.end?.value ? r.end.value.slice(0, 10) : null;
      const key = `${start}|${end ?? ""}`;
      if (!p.seen.has(key)) {
        p.seen.add(key);
        p.intervals.push({ start, end });
      }
    }
  }
  return players;
}

function inSeason(intervals, winStart, winEnd) {
  for (const iv of intervals) {
    const start = iv.start;
    // Cap an open-ended membership at start + 20y so ancient undated-end rows don't leak.
    const end = iv.end ?? `${Number(start.slice(0, 4)) + 20}${start.slice(4)}`;
    if (start <= winEnd && end >= winStart) return true;
  }
  return false;
}

function buildClubSeason(clubLabel, season, players) {
  const winStart = `${season.startYear}-07-01`;
  const winEnd = `${season.startYear + 1}-06-30`;
  const candidates = [...players.values()].filter((p) => inSeason(p.intervals, winStart, winEnd) && p.name);

  const byBucket = { GK: [], DEF: [], MID: [], FWD: [] };
  for (const p of candidates) byBucket[primaryPosition([...p.pos])].push(p);
  for (const b of Object.keys(byBucket)) byBucket[b].sort((a, c) => c.sitelinks - a.sitelinks);

  const chosen = [];
  for (const b of Object.keys(CAPS)) chosen.push(...byBucket[b].slice(0, CAPS[b]).map((p) => ({ ...p, bucket: b })));

  const counts = chosen.reduce((m, p) => ((m[p.bucket] = (m[p.bucket] || 0) + 1), m), {});
  for (const b of Object.keys(GATE)) if ((counts[b] || 0) < GATE[b]) return null; // completeness gate

  const name = cleanName(clubLabel);
  const id = `${slug(name)}-${season.seasonLabel}`;
  const players_out = chosen.map((p, i) => {
    const ovr = ratingFromSitelinks(p.sitelinks, season.league);
    const { att, def } = deriveAttDef(p.bucket, ovr);
    return { id: `${id}-${slug(p.name)}-${i}`, name: p.name, position: p.bucket, nationality: cleanNat(p.nat), rating: { ovr, att, def }, sl: p.sitelinks };
  });

  return { id, clubName: name, seasonLabel: season.seasonLabel, era: Math.floor(season.startYear / 10) * 10, finalPosition: 0, league: season.league, players: players_out, source: "wikidata" };
}

async function main() {
  // 1) participants per season
  const seasonClubs = [];
  const clubLabels = new Map(); // qid -> label
  for (const s of SEASONS) {
    try {
      const rows = await sparql(participantsQuery(s.label));
      const clubs = rows.map((r) => qid(r.club.value));
      seasonClubs.push({ season: s, clubs });
      console.log(`participants ${s.label}: ${clubs.length}`);
    } catch (e) {
      console.log(`participants ${s.label}: ERROR ${e.message}`);
      seasonClubs.push({ season: s, clubs: [] });
    }
  }

  // 2) fetch each distinct club's memberships once
  const need = [...new Set(seasonClubs.flatMap((sc) => sc.clubs))];
  console.log(`\nfetching squads for ${need.length} distinct clubs...`);
  const membershipByClub = new Map();
  let i = 0;
  for (const cq of need) {
    i++;
    try {
      const rows = await sparql(squadQuery(cq));
      membershipByClub.set(cq, processMemberships(rows));
      if (rows[0]?.playerLabel) clubLabels.set(cq, null); // label not in this query; resolved below
      process.stdout.write(`\r  ${i}/${need.length}`);
    } catch (e) {
      console.log(`\n  club ${cq}: ERROR ${e.message}`);
      membershipByClub.set(cq, new Map());
    }
  }
  console.log("");

  // club labels (one small query)
  const labelRows = await sparql(`SELECT ?c ?cLabel WHERE { VALUES ?c { ${need.map((q) => "wd:" + q).join(" ")} } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`);
  for (const r of labelRows) clubLabels.set(qid(r.c.value), r.cLabel.value);

  // 3) build club-seasons
  const built = [];
  let gatedOut = 0;
  for (const { season, clubs } of seasonClubs) {
    for (const cq of clubs) {
      const label = clubLabels.get(cq) || cq;
      const players = membershipByClub.get(cq);
      if (!players) continue;
      const cs = buildClubSeason(label, season, players);
      if (cs) built.push(cs);
      else gatedOut++;
    }
  }
  console.log(`\nbuilt ${built.length} club-seasons (${gatedOut} gated out for incomplete rosters)`);

  // 4) merge into generated.json by id
  let existing = [];
  if (existsSync(OUT)) existing = JSON.parse(readFileSync(OUT, "utf8"));
  const byId = new Map(existing.map((c) => [c.id, c]));
  for (const c of built) byId.set(c.id, c);
  const all = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(all, null, 0));
  console.log(`wrote ${all.length} total club-seasons to ${OUT}`);

  // sample
  const sample = built.find((c) => c.players.length >= 11);
  if (sample) {
    console.log(`\nsample: ${sample.clubName} ${sample.seasonLabel} (${sample.league}) — ${sample.players.length} players`);
    for (const p of [...sample.players].sort((a, b) => b.rating.ovr - a.rating.ovr).slice(0, 8))
      console.log(`  ${p.rating.ovr} ${p.position} ${p.name} (${p.nationality})`);
  }
}

main().catch((e) => {
  console.error("FAILED:", e);
  process.exit(1);
});
