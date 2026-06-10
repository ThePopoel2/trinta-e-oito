import { createRng } from "./rng";
import { MatchResult, OpponentTeam } from "./types";

/** Continental Cup: a group of four, then escalating two-legged knockouts. */
export interface CupDraw {
  group: OpponentTeam[]; // 3 group rivals
  qf: OpponentTeam;
  sf: OpponentTeam;
  final: OpponentTeam;
}

const avg = (o: OpponentTeam) => (o.strength.att + o.strength.def) / 2;

function pickBand(sorted: OpponentTeam[], rng: () => number, fromPct: number, toPct: number, exclude: Set<string>): OpponentTeam {
  const a = Math.floor(sorted.length * fromPct);
  const b = Math.max(a + 1, Math.floor(sorted.length * toPct));
  const band = sorted.slice(a, b).filter((o) => !exclude.has(o.id));
  const pool = band.length > 0 ? band : sorted.filter((o) => !exclude.has(o.id));
  return pool[Math.floor(rng() * pool.length)];
}

export function drawCup(bank: OpponentTeam[], seed: string): CupDraw {
  const rng = createRng(`${seed}:cupdraw`);
  const sorted = [...bank].sort((x, y) => avg(y) - avg(x)); // strongest first
  const used = new Set<string>();
  const take = (from: number, to: number) => {
    const o = pickBand(sorted, rng, from, to, used);
    used.add(o.id);
    return o;
  };
  // group: beatable-to-solid; knockouts escalate toward the very top
  const group = [take(0.25, 0.6), take(0.25, 0.6), take(0.25, 0.6)];
  return { group, qf: take(0.08, 0.25), sf: take(0.02, 0.08), final: take(0, 0.02) };
}

/** Aggregate score across two legs, from your perspective. */
export function aggregate(legs: MatchResult[], youId: string): { you: number; opp: number } {
  let you = 0;
  let opp = 0;
  for (const m of legs) {
    const youHome = m.homeId === youId;
    you += youHome ? m.homeGoals : m.awayGoals;
    opp += youHome ? m.awayGoals : m.homeGoals;
  }
  return { you, opp };
}

/** Penalty shootout: best of five, then sudden death. Never ties. */
export function shootout(rng: () => number): { you: number; opp: number; youWin: boolean } {
  let you = 0;
  let opp = 0;
  for (let i = 0; i < 5; i++) {
    if (rng() < 0.76) you++;
    if (rng() < 0.76) opp++;
  }
  while (you === opp) {
    const a = rng() < 0.76;
    const b = rng() < 0.76;
    if (a) you++;
    if (b) opp++;
  }
  return { you, opp, youWin: you > opp };
}
