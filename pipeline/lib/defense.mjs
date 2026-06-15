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
