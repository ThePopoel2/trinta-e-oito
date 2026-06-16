// Comprehensive open-data ingest: big-5 (1990-2026) + J1 League (1993-2025).
// big-5: Wikidata participants (P1923, disambiguated via P3450) per league-season.
// J1: P1923 is empty, so generate per-club calendar-year seasons from dated memberships.
// Ratings: fame (sitelinks) + league strength + age-at-season (DOB). Resumable disk cache.

import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { sparql, qid } from "./lib/sparql.mjs";
import { primaryPosition, rolesOf } from "./lib/positions.mjs";

const BUCKET_LETTER = { GK: "G", DEF: "D", MID: "M", FWD: "F" };
import { rateSeason, deriveAttDef } from "./lib/rating.mjs";
import { STAR_PEAKS } from "./lib/stars.mjs";
import { statsForTitle } from "./lib/wikistats.mjs";
import { defenseFor } from "./lib/defense.mjs";

export const matchedStars = new Set();

const OUT = "public/clubs.json";
const CACHE = "pipeline/.cache";

const LEAGUE_QID = {
  "Premier League": "Q9448",
  "La Liga": "Q324867",
  "Serie A": "Q15804",
  Bundesliga: "Q82595",
  "Ligue 1": "Q13394",
};
const J1_QID = "Q276445";
const BIG5 = Object.keys(LEAGUE_QID);
const YEARS = [];
for (let y = 1990; y <= 2025; y++) YEARS.push(y);

const GATE = { GK: 1, DEF: 4, MID: 3, FWD: 3 };
const CAPS = { GK: 2, DEF: 6, MID: 6, FWD: 5 };

const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const foldClub = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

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

// Seasons whose Wikidata items lack P1923: resolve hand-listed club labels instead.
const FALLBACK_PARTICIPANTS = {
  "2002–03 Fußball-Bundesliga": [
    "FC Bayern Munich", "VfB Stuttgart", "Borussia Dortmund", "Hamburger SV", "Hertha BSC",
    "SV Werder Bremen", "Schalke 04", "VfL Wolfsburg", "VfL Bochum", "Borussia Mönchengladbach",
    "Bayer 04 Leverkusen", "Hannover 96", "1. FC Kaiserslautern", "TSV 1860 München",
    "Hansa Rostock", "Arminia Bielefeld", "FC Energie Cottbus", "1. FC Nürnberg",
  ],
  "2023–24 Serie A": [
    "Inter Milan", "AC Milan", "Juventus FC", "Atalanta BC", "Bologna FC 1909", "AS Roma",
    "SS Lazio", "ACF Fiorentina", "Torino FC", "SSC Napoli", "Genoa CFC", "AC Monza",
    "Hellas Verona FC", "US Lecce", "Udinese Calcio", "Cagliari Calcio", "Empoli FC",
    "Frosinone Calcio", "US Sassuolo Calcio", "U.S. Salernitana 1919",
  ],
  "2024–25 Serie A": [
    "SSC Napoli", "Inter Milan", "Atalanta BC", "Juventus FC", "AS Roma", "ACF Fiorentina",
    "SS Lazio", "AC Milan", "Bologna FC 1909", "Como 1907", "Torino FC", "Udinese Calcio",
    "Genoa CFC", "Hellas Verona FC", "Cagliari Calcio", "Parma Calcio 1913", "US Lecce",
    "Empoli FC", "Venezia FC", "AC Monza",
  ],
  "2025–26 Serie A": [
    "SSC Napoli", "Inter Milan", "Atalanta BC", "Juventus FC", "AS Roma", "ACF Fiorentina",
    "SS Lazio", "AC Milan", "Bologna FC 1909", "Como 1907", "Torino FC", "Udinese Calcio",
    "Genoa CFC", "Hellas Verona FC", "Cagliari Calcio", "Parma Calcio 1913", "US Lecce",
    "US Sassuolo Calcio", "AC Pisa 1909", "US Cremonese",
  ],
  "2025–26 Premier League": [
    "Arsenal F.C.", "Aston Villa F.C.", "AFC Bournemouth", "Brentford F.C.",
    "Brighton & Hove Albion F.C.", "Burnley F.C.", "Chelsea F.C.", "Crystal Palace F.C.",
    "Everton F.C.", "Fulham F.C.", "Leeds United F.C.", "Liverpool F.C.",
    "Manchester City F.C.", "Manchester United F.C.", "Newcastle United F.C.",
    "Nottingham Forest F.C.", "Sunderland A.F.C.", "Tottenham Hotspur F.C.",
    "West Ham United F.C.", "Wolverhampton Wanderers F.C.",
  ],
};

async function resolveClub(label) {
  const q = `SELECT ?c WHERE { { ?c rdfs:label "${label}"@en } UNION { ?c skos:altLabel "${label}"@en } ?c wdt:P31/wdt:P279* wd:Q476028 . } LIMIT 1`;
  try {
    const r = await sparql(q);
    return r.length ? qid(r[0].c.value) : null;
  } catch {
    return null;
  }
}

async function fallbackParticipants(labels) {
  for (const label of labels) {
    const list = FALLBACK_PARTICIPANTS[label];
    if (!list) continue;
    const out = [];
    for (const name of list) {
      const cq = await resolveClub(name);
      if (cq) out.push(cq);
      else console.log(`  unresolved club label: ${name}`);
    }
    if (out.length >= 14) return out;
    console.log(`  fallback for ${label} resolved only ${out.length} clubs; skipping`);
  }
  return null;
}

// P1923 sometimes lists club-SEASON items ("2020-21 FC Bayern Munich season") or
// post-2020 "men's team" items (e.g. Q97905894) instead of the club that actually
// carries the P54 squad. Follow P5138 (season of club) or P361 (part of -> club,
// only when the target is a football club) back to the real club item.
async function participants(label, leagueQid) {
  const q = (constraint) =>
    `SELECT DISTINCT ?team WHERE {
       ?s rdfs:label "${label}"@en . ${constraint} ?s wdt:P1923 ?p .
       OPTIONAL { ?p wdt:P5138 ?viaSeason }
       OPTIONAL { ?p wdt:P361 ?viaTeam . ?viaTeam wdt:P31/wdt:P279* wd:Q476028 }
       BIND(COALESCE(?viaSeason, ?viaTeam, ?p) AS ?team)
     }`;
  const con = await sparql(q(`?s wdt:P3450 wd:${leagueQid} .`));
  if (con.length >= 14 && con.length <= 24) return con.map((r) => qid(r.team.value));
  const unc = await sparql(q(""));
  if (unc.length >= 14 && unc.length <= 24) return unc.map((r) => qid(r.team.value));
  return null;
}

function squadQuery(clubQid) {
  return `
SELECT ?player ?playerLabel ?posLabel ?natLabel ?start ?end ?sitelinks ?dob ?apps ?goals WHERE {
  ?player p:P54 ?st . ?st ps:P54 wd:${clubQid} .
  ?player wikibase:sitelinks ?sitelinks .
  OPTIONAL { ?st pq:P580 ?start. } OPTIONAL { ?st pq:P582 ?end. }
  OPTIONAL { ?st pq:P1350 ?apps. } OPTIONAL { ?st pq:P1351 ?goals. }
  OPTIONAL { ?player wdt:P413 ?pos. }
  OPTIONAL { ?player wdt:P1532 ?natSport. }
  OPTIONAL { ?player wdt:P27 ?natCit. }
  BIND(COALESCE(?natSport, ?natCit) AS ?nat)
  OPTIONAL { ?player wdt:P569 ?dob. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
}

async function clubRows(cq) {
  const p = `${CACHE}/${cq}.json`;
  if (existsSync(p)) {
    try {
      return JSON.parse(readFileSync(p, "utf8"));
    } catch {
      /* corrupt: refetch */
    }
  }
  let rows;
  try {
    rows = await sparql(squadQuery(cq));
  } catch (e) {
    console.log(`\n  skip club ${cq}: ${e.message}`);
    return [];
  }
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(p, JSON.stringify(rows));
  return rows;
}

const isDate = (v) => typeof v === "string" && /^\d{4}-/.test(v);

function processMemberships(rows) {
  const players = new Map();
  for (const r of rows) {
    const id = r.player.value;
    if (!players.has(id)) players.set(id, { name: r.playerLabel?.value, pos: new Set(), nat: r.natLabel?.value, sitelinks: Number(r.sitelinks?.value || 0), dobYear: r.dob?.value ? Number(r.dob.value.slice(0, 4)) : null, intervals: [], seen: new Set() });
    const p = players.get(id);
    if (r.posLabel?.value) p.pos.add(r.posLabel.value);
    if (r.natLabel?.value && !p.nat) p.nat = r.natLabel.value;
    if (r.dob?.value && !p.dobYear) p.dobYear = Number(r.dob.value.slice(0, 4));
    if (isDate(r.start?.value)) {
      const start = r.start.value.slice(0, 10);
      const end = isDate(r.end?.value) ? r.end.value.slice(0, 10) : null;
      const key = `${start}|${end ?? ""}`;
      if (!p.seen.has(key)) {
        p.seen.add(key);
        p.intervals.push({
          start,
          end,
          apps: r.apps?.value !== undefined ? Number(r.apps.value) : null,
          goals: r.goals?.value !== undefined ? Number(r.goals.value) : null,
        });
      }
    }
  }
  return players;
}

const ivEnd = (iv) => iv.end ?? `${Number(iv.start.slice(0, 4)) + 20}${iv.start.slice(4)}`;

function inSeason(intervals, winStart, winEnd) {
  for (const iv of intervals) {
    if (iv.start <= winEnd && ivEnd(iv) >= winStart) return true;
  }
  return false;
}

/** The stint that covers this season window (largest overlap wins). */
function stintFor(intervals, winStart, winEnd) {
  let best = null;
  let bestOverlap = -1;
  for (const iv of intervals) {
    const end = ivEnd(iv);
    if (iv.start > winEnd || end < winStart) continue;
    const overlap = Math.min(Date.parse(end), Date.parse(winEnd)) - Math.max(Date.parse(iv.start), Date.parse(winStart));
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      best = iv;
    }
  }
  return best;
}

async function buildClubSeason(clubLabel, league, seasonLabel, era, winStart, winEnd, midYear, players) {
  const defenseMap = await defenseFor(league, seasonLabel); // Map or empty
  const LEAGUE_GAMES = { "Premier League": 38, "La Liga": 38, "Serie A": 38, Bundesliga: 34, "Ligue 1": 38, "J1 League": 34 };
  const cands = [...players.values()].filter((p) => p.name && inSeason(p.intervals, winStart, winEnd));
  const byBucket = { GK: [], DEF: [], MID: [], FWD: [] };
  for (const p of cands) byBucket[primaryPosition([...p.pos])].push(p);
  for (const b of Object.keys(byBucket)) byBucket[b].sort((a, c) => c.sitelinks - a.sitelinks);
  const chosen = [];
  for (const b of Object.keys(CAPS)) chosen.push(...byBucket[b].slice(0, CAPS[b]).map((p) => ({ ...p, bucket: b })));
  const counts = chosen.reduce((m, p) => ((m[p.bucket] = (m[p.bucket] || 0) + 1), m), {});
  for (const b of Object.keys(GATE)) if ((counts[b] || 0) < GATE[b]) return null;

  const name = cleanName(clubLabel);
  const teamDef = defenseMap.get(name) ?? null;
  const fullPos = teamDef?.tablePosition ?? 0;
  const id = `${slug(name)}-${seasonLabel}`;
  const out = [];
  for (let i = 0; i < chosen.length; i++) {
    const p = chosen[i];
    const age = p.dobYear ? midYear - p.dobYear : null;
    const peak = STAR_PEAKS[p.name] ?? null;
    if (peak) matchedStars.add(p.name);
    const wikiRows = await statsForTitle(p.name);
    const sRow = wikiRows.find((r) => r.season === seasonLabel && foldClub(r.club) === foldClub(name));
    const season = sRow
      ? { apps: sRow.apps, goals: sRow.goals, assists: sRow.assists, cleanSheets: sRow.cleanSheets }
      : null;
    const stintIv = stintFor(p.intervals, winStart, winEnd);
    const stint = stintIv && stintIv.apps != null
      ? { apps: stintIv.apps, goals: stintIv.goals ?? 0, years: Math.max(1, (Number(stintIv.end?.slice(0, 4)) || Number(winEnd.slice(0, 4))) - (Number(stintIv.start?.slice(0, 4)) || Number(winStart.slice(0, 4)))) }
      : null;
    const defense = teamDef
      ? { cleanSheetRate: teamDef.cleanSheets / teamDef.matches, goalsConcededPerGame: teamDef.goalsConceded / teamDef.matches, tablePosition: teamDef.tablePosition, tableSize: teamDef.tableSize }
      : null;
    const prof = rolesOf([...p.pos]);
    const { ovr } = rateSeason({
      position: p.bucket, role: prof.role, age, league, sitelinks: p.sitelinks,
      leagueGames: LEAGUE_GAMES[league] ?? 38,
      season, stint, defense, peak,
    });
    const { att, def } = deriveAttDef(p.bucket, ovr);
    out.push({
      id: `${id}-${slug(p.name)}-${i}`,
      name: p.name,
      position: p.bucket,
      nationality: cleanNat(p.nat),
      rating: { ovr, att, def },
      sl: p.sitelinks,
      a: age,
      ps: prof.buckets.map((b) => BUCKET_LETTER[b]).join(""),
      r: prof.role,
    });
  }
  return { id, clubName: name, seasonLabel, era, finalPosition: fullPos, league, players: out, source: "wikidata" };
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
  // big-5 participants
  const seasonClubs = [];
  for (const league of BIG5) {
    for (const y of YEARS) {
      let clubs = null, used = null;
      const candidates = labelCandidates(league, y);
      for (const label of candidates) {
        clubs = await participants(label, LEAGUE_QID[league]);
        if (clubs) { used = label; break; }
      }
      if (!clubs) {
        clubs = await fallbackParticipants(candidates);
        if (clubs) used = `${candidates[0]} (fallback list)`;
      }
      if (clubs) {
        seasonClubs.push({ league, y, seasonLabel: seasonStr(y).replace("–", "-"), clubs });
        console.log(`OK  ${used}: ${clubs.length}`);
      } else console.log(`--  ${league} ${seasonStr(y)}: none`);
    }
  }

  // J1 club set (P1923 empty -> use club's league + the few populated seasons)
  const j1rows = await sparql(`SELECT DISTINCT ?club WHERE { { ?club wdt:P118 wd:${J1_QID} } UNION { ?s wdt:P3450 wd:${J1_QID} ; wdt:P1923 ?club } ?club wdt:P31/wdt:P279* wd:Q476028 . }`);
  const j1Clubs = j1rows.map((r) => qid(r.club.value));
  console.log(`\nJ1 clubs: ${j1Clubs.length}`);

  const needed = [...new Set([...seasonClubs.flatMap((s) => s.clubs), ...j1Clubs])];
  console.log(`${seasonClubs.length} big-5 league-seasons; ${needed.length} distinct clubs\n`);

  const labels = await labelsFor(needed);
  const byId = existsSync(OUT) ? new Map(JSON.parse(readFileSync(OUT, "utf8")).map((c) => [c.id, c])) : new Map();
  const memo = new Map();
  const mem = async (cq) => {
    if (!memo.has(cq)) memo.set(cq, processMemberships(await clubRows(cq)));
    return memo.get(cq);
  };

  // big-5 build (split-year windows)
  let done = 0;
  const altOf = new Map(); // squadless team-item qid -> club qid resolved via label
  for (const sc of seasonClubs) {
    for (const cq of sc.clubs) {
      try {
        let cs = await buildClubSeason(labels.get(cq) || cq, sc.league, sc.seasonLabel, Math.floor(sc.y / 10) * 10, `${sc.y}-07-01`, `${sc.y + 1}-06-30`, sc.y, await mem(cq));
        if (!cs && labels.get(cq)) {
          // squad gate failed: possibly a squadless men's-team item; retry via its label
          if (!altOf.has(cq)) altOf.set(cq, await resolveClub(labels.get(cq)));
          const alt = altOf.get(cq);
          if (alt && alt !== cq) {
            cs = await buildClubSeason(labels.get(cq), sc.league, sc.seasonLabel, Math.floor(sc.y / 10) * 10, `${sc.y}-07-01`, `${sc.y + 1}-06-30`, sc.y, await mem(alt));
            if (cs) console.log(`\n  label-rescued ${labels.get(cq)} (${cq} -> ${alt})`);
          }
        }
        if (cs) byId.set(cs.id, cs);
      } catch (e) {
        console.log(`\n  err ${cq}: ${e.message}`);
      }
    }
    if (++done % 5 === 0) { writeFileSync(OUT, JSON.stringify([...byId.values()], null, 0)); process.stdout.write(`\r  big-5: ${byId.size} club-seasons (${done}/${seasonClubs.length})`); }
  }

  // J1 build (per-club calendar-year)
  let j = 0;
  for (const cq of j1Clubs) {
    try {
      const players = await mem(cq);
      for (let y = 1993; y <= 2025; y++) {
        const cs = await buildClubSeason(labels.get(cq) || cq, "J1 League", String(y), Math.floor(y / 10) * 10, `${y}-01-01`, `${y}-12-31`, y, players);
        if (cs) byId.set(cs.id, cs);
      }
    } catch (e) {
      console.log(`\n  err J1 ${cq}: ${e.message}`);
    }
    if (++j % 5 === 0) { writeFileSync(OUT, JSON.stringify([...byId.values()], null, 0)); process.stdout.write(`\r  +J1: ${byId.size} club-seasons (${j}/${j1Clubs.length})`); }
  }

  writeFileSync(OUT, JSON.stringify([...byId.values()], null, 0));
  const j1n = [...byId.values()].filter((c) => c.league === "J1 League").length;
  console.log(`\n\nDONE: ${byId.size} club-seasons (${j1n} J1) -> ${OUT}`);

  const unmatched = Object.keys(STAR_PEAKS).filter((n) => !matchedStars.has(n));
  console.log(`star anchors matched: ${matchedStars.size}/${Object.keys(STAR_PEAKS).length}`);
  if (unmatched.length) console.log(`UNMATCHED anchors (check label spelling):\n  ${unmatched.join("\n  ")}`);
}

if (process.argv.includes("--one")) {
  // Smoke-run: build a single known Premier League club-season (Arsenal 2003-04)
  // and print players with OVR + ratingTier. Uses real network (Wikipedia + football-data).
  (async () => {
    try {
      const arsenalQid = "Q9617"; // Arsenal F.C. on Wikidata
      const players = processMemberships(await clubRows(arsenalQid));
      const cs = await buildClubSeason("Arsenal F.C.", "Premier League", "2003-04", 2000, "2003-07-01", "2004-06-30", 2003, players);
      if (!cs) { console.log("No club-season built (gate failed)"); process.exit(1); }
      console.log(`\n=== ${cs.clubName} ${cs.seasonLabel} (finalPosition: ${cs.finalPosition}) ===`);
      for (const p of cs.players) {
        console.log(`  ${p.position} | ${p.name} | ovr=${p.rating.ovr} | tier=${p.ratingTier}`);
      }
    } catch (e) {
      console.error("FAILED:", e);
      process.exit(1);
    }
  })();
} else {
  main().catch((e) => {
    console.error("FAILED:", e);
    process.exit(1);
  });
}
