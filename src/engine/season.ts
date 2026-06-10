import { simulateMatch } from "./match";
import {
  MatchResult,
  OpponentTeam,
  SeasonResult,
  SimParams,
  StandingRow,
  TeamStrength,
  WinTier,
} from "./types";
import { createRng } from "./rng";

type Fixture = { homeId: string; awayId: string };

const avgStrength = (o: OpponentTeam) => (o.strength.att + o.strength.def) / 2;

function take(pool: OpponentTeam[], n: number, rng: () => number): OpponentTeam[] {
  const p = [...pool];
  const out: OpponentTeam[] = [];
  for (let i = 0; i < n && p.length > 0; i++) {
    const idx = Math.floor(rng() * p.length);
    out.push(p[idx]);
    p.splice(idx, 1);
  }
  return out;
}

/** Guarantee a thin tail of strong "boss" sides (the legends sit here) plus mostly
 * beatable fillers, so 38-0 needs you to survive real tests (see PRD D.4). */
export function drawOpponents(
  bank: OpponentTeam[],
  rng: () => number,
  count = 19
): OpponentTeam[] {
  if (bank.length <= count) return [...bank].slice(0, count);
  const sorted = [...bank].sort((a, b) => avgStrength(b) - avgStrength(a));
  const bossPool = sorted.slice(0, Math.max(8, Math.ceil(bank.length * 0.03)));
  const rest = sorted.slice(bossPool.length);
  const bosses = take(bossPool, Math.min(4, count), rng);
  const fillers = take(rest, count - bosses.length, rng);
  return [...bosses, ...fillers];
}

/** Double round-robin fixtures involving `youId` (home once, away once per opp). */
export function buildSchedule(youId: string, opponents: OpponentTeam[]): Fixture[] {
  const fx: Fixture[] = [];
  for (const o of opponents) {
    fx.push({ homeId: youId, awayId: o.id });
    fx.push({ homeId: o.id, awayId: youId });
  }
  return fx;
}

function fullLeagueFixtures(ids: string[]): Fixture[] {
  const fx: Fixture[] = [];
  for (const h of ids) for (const a of ids) if (h !== a) fx.push({ homeId: h, awayId: a });
  return fx;
}

export function emptyRow(teamId: string, teamName: string): StandingRow {
  return { teamId, teamName, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 };
}

export function applyResult(rows: Map<string, StandingRow>, r: MatchResult): void {
  const h = rows.get(r.homeId)!;
  const a = rows.get(r.awayId)!;
  h.played++;
  a.played++;
  h.gf += r.homeGoals;
  h.ga += r.awayGoals;
  a.gf += r.awayGoals;
  a.ga += r.homeGoals;
  if (r.outcome === "home") {
    h.won++;
    h.points += 3;
    a.lost++;
  } else if (r.outcome === "away") {
    a.won++;
    a.points += 3;
    h.lost++;
  } else {
    h.drawn++;
    a.drawn++;
    h.points++;
    a.points++;
  }
}

export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort(
    (x, y) =>
      y.points - x.points ||
      y.gd - x.gd ||
      y.gf - x.gf ||
      x.teamName.localeCompare(y.teamName)
  );
}

export function classifyTier(your: StandingRow, standings: StandingRow[]): WinTier {
  if (your.won === 38) return "PERFECT";
  if (your.lost === 0) return "INVINCIBLE";
  if (standings[0].teamId === your.teamId) return "CHAMPION";
  return "NONE";
}

export function simulateSeason(
  yourStrength: TeamStrength,
  yourId: string,
  yourName: string,
  bank: OpponentTeam[],
  seed: string,
  p: SimParams
): SeasonResult {
  const rng = createRng(`${seed}:season`);
  const opponents = drawOpponents(bank, rng, 19);

  const strengthById = new Map<string, TeamStrength>();
  strengthById.set(yourId, yourStrength);
  for (const o of opponents) strengthById.set(o.id, o.strength);

  const ids = [yourId, ...opponents.map((o) => o.id)];
  const fixtures = fullLeagueFixtures(ids);

  const rows = new Map<string, StandingRow>();
  rows.set(yourId, emptyRow(yourId, yourName));
  for (const o of opponents) rows.set(o.id, emptyRow(o.id, o.name));

  const results: MatchResult[] = [];
  for (const f of fixtures) {
    const r = simulateMatch(
      f.homeId,
      f.awayId,
      strengthById.get(f.homeId)!,
      strengthById.get(f.awayId)!,
      p,
      rng()
    );
    results.push(r);
    applyResult(rows, r);
  }

  for (const row of rows.values()) row.gd = row.gf - row.ga;
  const standings = sortStandings([...rows.values()]);
  const yourRow = rows.get(yourId)!;
  const tier = classifyTier(yourRow, standings);

  // Your 38 matches, in schedule order, for the tracker UI.
  const yourResults = results.filter((r) => r.homeId === yourId || r.awayId === yourId);

  return { standings, yourTeamId: yourId, yourRow, results: yourResults, tier };
}
