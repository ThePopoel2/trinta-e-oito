import { Position, SeedPlayer } from "./types";
import { createRng } from "./rng";

export interface GoalEvent {
  minute: number; // 1..90
  stoppage: number; // added minutes shown as 45+n / 90+n (0 if none)
  side: "home" | "away";
  scorer: string;
}

// Attacking threat by position, for weighted scorer sampling.
const THREAT: Record<Position, number> = { GK: 0.02, DEF: 0.45, MID: 1.4, FWD: 3.0 };

export function pickScorer(players: SeedPlayer[], rng: () => number): string {
  if (players.length === 0) return "Unknown";
  const weights = players.map((p) => THREAT[p.position] * (0.5 + p.rating.att / 100));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < players.length; i++) {
    r -= weights[i];
    if (r < 0) return players[i].name;
  }
  return players[players.length - 1].name;
}

// Goal-minute intensity rises toward 90' (empirical: most goals fall in 81-90'),
// with small surges just before half-time and full-time.
function minuteWeight(m: number): number {
  let w = 0.6 + (m / 90) * 0.95;
  if (m >= 43 && m <= 45) w *= 1.25;
  if (m >= 86) w *= 1.4;
  return w;
}

const MINUTE = (() => {
  const cdf: number[] = [];
  let acc = 0;
  for (let m = 1; m <= 90; m++) {
    acc += minuteWeight(m);
    cdf.push(acc);
  }
  return { cdf, total: acc };
})();

export function goalMinute(rng: () => number): number {
  const r = rng() * MINUTE.total;
  for (let m = 1; m <= 90; m++) if (r <= MINUTE.cdf[m - 1]) return m;
  return 90;
}

/**
 * Build a minute-by-minute goal timeline consistent with a final scoreline.
 * Goal counts come from the (Dixon-Coles) match result; this only assigns when
 * and who. Deterministic given the rng.
 */
export function buildTimeline(
  homeGoals: number,
  awayGoals: number,
  homePlayers: SeedPlayer[],
  awayPlayers: SeedPlayer[],
  rng: () => number
): GoalEvent[] {
  const raw: { minute: number; side: "home" | "away"; scorer: string }[] = [];
  for (let i = 0; i < homeGoals; i++)
    raw.push({ minute: goalMinute(rng), side: "home", scorer: pickScorer(homePlayers, rng) });
  for (let i = 0; i < awayGoals; i++)
    raw.push({ minute: goalMinute(rng), side: "away", scorer: pickScorer(awayPlayers, rng) });

  raw.sort((a, b) => a.minute - b.minute);

  // Convert collisions on the same minute into stoppage-time offsets so two goals
  // never display on the exact same clock tick.
  const out: GoalEvent[] = [];
  let prev = -1;
  let run = 0;
  for (const g of raw) {
    if (g.minute === prev) run += 1;
    else run = 0;
    prev = g.minute;
    out.push({ minute: g.minute, stoppage: run, side: g.side, scorer: g.scorer });
  }
  return out;
}

/** Display label e.g. "23'" or "90+2'". */
export function minuteLabel(e: GoalEvent): string {
  return e.stoppage > 0 ? `${e.minute}+${e.stoppage}'` : `${e.minute}'`;
}

/**
 * The canonical timeline for one of YOUR league matches. Seeded purely by
 * (round, scoreline, opponent), so the animation and any later tally (e.g. the
 * Golden Boot) reproduce the exact same scorers.
 */
export function yourMatchTimeline(
  round: number,
  m: { homeId: string; awayId: string; homeGoals: number; awayGoals: number },
  youId: string,
  yourPlayers: SeedPlayer[],
  oppPlayers: SeedPlayer[]
): GoalEvent[] {
  const youHome = m.homeId === youId;
  const oppId = youHome ? m.awayId : m.homeId;
  const rng = createRng(`tl:${round}:${m.homeGoals}-${m.awayGoals}:${oppId}`);
  return buildTimeline(
    m.homeGoals,
    m.awayGoals,
    youHome ? yourPlayers : oppPlayers,
    youHome ? oppPlayers : yourPlayers,
    rng
  );
}
