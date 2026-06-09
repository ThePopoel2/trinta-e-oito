import { DraftPick, Position, SeedPlayer, TeamStrength } from "./types";

const ATT_W: Record<Position, number> = { GK: 0, DEF: 0.3, MID: 0.7, FWD: 1.0 };
const DEF_W: Record<Position, number> = { GK: 1.0, DEF: 1.0, MID: 0.6, FWD: 0.2 };

export function aggregateStrength(players: SeedPlayer[]): TeamStrength {
  let attNum = 0,
    attDen = 0,
    defNum = 0,
    defDen = 0;
  for (const p of players) {
    attNum += p.rating.att * ATT_W[p.position];
    attDen += ATT_W[p.position];
    defNum += p.rating.def * DEF_W[p.position];
    defDen += DEF_W[p.position];
  }
  return {
    att: attDen > 0 ? attNum / attDen : 0,
    def: defDen > 0 ? defNum / defDen : 0,
  };
}

/** Fraction of player-pairs sharing club, nationality, or era. 0..1. */
export function chemistry(picks: DraftPick[]): number {
  if (picks.length < 2) return 0;
  let linked = 0,
    total = 0;
  for (let i = 0; i < picks.length; i++) {
    for (let j = i + 1; j < picks.length; j++) {
      total++;
      const a = picks[i],
        b = picks[j];
      if (
        a.clubName === b.clubName ||
        a.player.nationality === b.player.nationality ||
        a.era === b.era
      ) {
        linked++;
      }
    }
  }
  return total > 0 ? linked / total : 0;
}

export function teamStrengthFromDraft(picks: DraftPick[], chemFactor = 0.06): TeamStrength {
  const base = aggregateStrength(picks.map((p) => p.player));
  const chem = chemistry(picks);
  const mult = 1 + chemFactor * chem;
  return {
    att: Math.min(100, base.att * mult),
    def: Math.min(100, base.def * mult),
  };
}
