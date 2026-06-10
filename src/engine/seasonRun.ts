import { simulateMatch } from "./match";
import { createRng } from "./rng";
import { drawOpponents, emptyRow, sortStandings, classifyTier } from "./season";
import { doubleRoundRobin, MatchdayResult } from "./matchday";
import { MatchResult, OpponentTeam, SimParams, StandingRow, TeamStrength, WinTier } from "./types";

/**
 * Incremental season: opponents/schedule fixed up-front, but each round is simulated
 * only when played, with whatever team strength (tactic) you bring to it. Each round
 * has its own RNG stream (`seed:round:N`), so changing tactics never shifts another
 * round's randomness — results stay reproducible from (seed, XI, tactic log).
 */
export interface SeasonRun {
  seed: string;
  yourTeamId: string;
  yourName: string;
  opponents: OpponentTeam[];
  schedule: { homeId: string; awayId: string }[][];
  strengthById: Record<string, TeamStrength>;
  nameById: Record<string, string>;
  rows: Record<string, StandingRow>;
  matchdays: MatchdayResult[];
}

export function createSeasonRun(
  yourId: string,
  yourName: string,
  bank: OpponentTeam[],
  seed: string
): SeasonRun {
  const rng = createRng(`${seed}:setup`);
  const opponents = drawOpponents(bank, rng, 19);
  const ids = [yourId, ...opponents.map((o) => o.id)];
  const schedule = doubleRoundRobin(ids);

  const strengthById: Record<string, TeamStrength> = {};
  const nameById: Record<string, string> = { [yourId]: yourName };
  const rows: Record<string, StandingRow> = { [yourId]: emptyRow(yourId, yourName) };
  for (const o of opponents) {
    strengthById[o.id] = o.strength;
    nameById[o.id] = o.name;
    rows[o.id] = emptyRow(o.id, o.name);
  }
  return { seed, yourTeamId: yourId, yourName, opponents, schedule, strengthById, nameById, rows, matchdays: [] };
}

function applyToRows(rows: Record<string, StandingRow>, m: MatchResult): void {
  const h = rows[m.homeId];
  const a = rows[m.awayId];
  h.played++; a.played++;
  h.gf += m.homeGoals; h.ga += m.awayGoals;
  a.gf += m.awayGoals; a.ga += m.homeGoals;
  if (m.outcome === "home") { h.won++; h.points += 3; a.lost++; }
  else if (m.outcome === "away") { a.won++; a.points += 3; h.lost++; }
  else { h.drawn++; a.drawn++; h.points++; a.points++; }
}

/** Simulate the next round with `yourStrength` (tactic already applied). Pure: returns a new run. */
export function playRound(
  run: SeasonRun,
  yourStrength: TeamStrength,
  p: SimParams
): { run: SeasonRun; matchday: MatchdayResult } {
  const idx = run.matchdays.length;
  if (idx >= run.schedule.length) throw new Error("season already complete");
  const rng = createRng(`${run.seed}:round:${idx + 1}`);

  const rows: Record<string, StandingRow> = {};
  for (const [k, v] of Object.entries(run.rows)) rows[k] = { ...v };

  const matches: MatchResult[] = [];
  for (const f of run.schedule[idx]) {
    const hs = f.homeId === run.yourTeamId ? yourStrength : run.strengthById[f.homeId];
    const as = f.awayId === run.yourTeamId ? yourStrength : run.strengthById[f.awayId];
    const m = simulateMatch(f.homeId, f.awayId, hs, as, p, rng());
    matches.push(m);
    applyToRows(rows, m);
  }
  for (const r of Object.values(rows)) r.gd = r.gf - r.ga;

  const standings = sortStandings(Object.values(rows).map((r) => ({ ...r })));
  const yourMatch = matches.find((m) => m.homeId === run.yourTeamId || m.awayId === run.yourTeamId)!;
  const matchday: MatchdayResult = { round: idx + 1, matches, yourMatch, standings };
  return { run: { ...run, rows, matchdays: [...run.matchdays, matchday] }, matchday };
}

export interface SeasonFinal {
  standings: StandingRow[];
  yourRow: StandingRow;
  tier: WinTier;
}

export function finishRun(run: SeasonRun): SeasonFinal {
  const standings = sortStandings(Object.values(run.rows).map((r) => ({ ...r })));
  const yourRow = standings.find((s) => s.teamId === run.yourTeamId)!;
  return { standings, yourRow, tier: classifyTier(yourRow, standings) };
}
