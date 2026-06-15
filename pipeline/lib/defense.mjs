import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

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
