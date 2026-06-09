import { simulateMatch } from "./match";
import { createRng } from "./rng";
import { drawOpponents, emptyRow, applyResult, sortStandings, classifyTier } from "./season";
import {
  MatchResult,
  OpponentTeam,
  SimParams,
  StandingRow,
  TeamStrength,
  WinTier,
} from "./types";

type Fixture = { homeId: string; awayId: string };

export interface MatchdayResult {
  round: number; // 1..38
  matches: MatchResult[];
  yourMatch: MatchResult;
  standings: StandingRow[]; // cumulative snapshot AFTER this round
}

export interface SeasonByMatchday {
  yourTeamId: string;
  yourName: string;
  opponents: OpponentTeam[];
  matchdays: MatchdayResult[];
  finalStandings: StandingRow[];
  yourRow: StandingRow;
  tier: WinTier;
}

/** Circle method: single round-robin into (n-1) rounds, each with n/2 matches. */
function circleMethod(ids: string[]): Fixture[][] {
  const arr = [...ids];
  const n = arr.length;
  const rounds: Fixture[][] = [];
  for (let r = 0; r < n - 1; r++) {
    const matches: Fixture[] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      // Alternate the fixed pairing's home/away each round so nobody is always home.
      if (i === 0 && r % 2 === 1) matches.push({ homeId: b, awayId: a });
      else matches.push({ homeId: a, awayId: b });
    }
    rounds.push(matches);
    // rotate all but the first element clockwise
    const fixed = arr[0];
    const rest = arr.slice(1);
    rest.unshift(rest.pop()!);
    arr.splice(0, arr.length, fixed, ...rest);
  }
  return rounds;
}

/** Double round-robin: 38 rounds for 20 teams (second half mirrors home/away). */
export function doubleRoundRobin(ids: string[]): Fixture[][] {
  const first = circleMethod(ids);
  const second = first.map((round) => round.map((m) => ({ homeId: m.awayId, awayId: m.homeId })));
  return [...first, ...second];
}

export function simulateSeasonByMatchday(
  yourStrength: TeamStrength,
  yourId: string,
  yourName: string,
  bank: OpponentTeam[],
  seed: string,
  p: SimParams
): SeasonByMatchday {
  const rng = createRng(`${seed}:season`);
  const opponents = drawOpponents(bank, rng, 19);

  const strengthById = new Map<string, TeamStrength>();
  strengthById.set(yourId, yourStrength);
  for (const o of opponents) strengthById.set(o.id, o.strength);

  const nameById = new Map<string, string>();
  nameById.set(yourId, yourName);
  for (const o of opponents) nameById.set(o.id, o.name);

  const ids = [yourId, ...opponents.map((o) => o.id)];
  const schedule = doubleRoundRobin(ids);

  const rows = new Map<string, StandingRow>();
  for (const id of ids) rows.set(id, emptyRow(id, nameById.get(id)!));

  const matchdays: MatchdayResult[] = [];
  for (let r = 0; r < schedule.length; r++) {
    const matches: MatchResult[] = [];
    for (const f of schedule[r]) {
      const res = simulateMatch(
        f.homeId,
        f.awayId,
        strengthById.get(f.homeId)!,
        strengthById.get(f.awayId)!,
        p,
        rng()
      );
      matches.push(res);
      applyResult(rows, res);
    }
    for (const row of rows.values()) row.gd = row.gf - row.ga;
    const snapshot = sortStandings([...rows.values()].map((row) => ({ ...row })));
    const yourMatch = matches.find((m) => m.homeId === yourId || m.awayId === yourId)!;
    matchdays.push({ round: r + 1, matches, yourMatch, standings: snapshot });
  }

  const finalStandings = matchdays[matchdays.length - 1].standings;
  const yourRow = finalStandings.find((s) => s.teamId === yourId)!;
  const tier = classifyTier(yourRow, finalStandings);

  return { yourTeamId: yourId, yourName, opponents, matchdays, finalStandings, yourRow, tier };
}
