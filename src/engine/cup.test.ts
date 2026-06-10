import { describe, it, expect } from "vitest";
import { drawCup, aggregate, shootout } from "./cup";
import { createRng } from "./rng";
import { MatchResult, OpponentTeam } from "./types";

function bank(n: number): OpponentTeam[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `t${i}`,
    name: `T${i}`,
    strength: { att: 40 + (i % 55), def: 40 + (i % 55) },
    difficultyBand: "mid" as const,
  }));
}

describe("drawCup", () => {
  it("draws six distinct opponents, escalating toward the final", () => {
    const d = drawCup(bank(200), "s1");
    const ids = [...d.group.map((g) => g.id), d.qf.id, d.sf.id, d.final.id];
    expect(new Set(ids).size).toBe(6);
    const avg = (o: OpponentTeam) => (o.strength.att + o.strength.def) / 2;
    expect(avg(d.final)).toBeGreaterThanOrEqual(avg(d.qf));
  });

  it("is deterministic per seed", () => {
    const a = drawCup(bank(200), "same");
    const b = drawCup(bank(200), "same");
    expect(a.final.id).toBe(b.final.id);
    expect(a.group.map((g) => g.id)).toEqual(b.group.map((g) => g.id));
  });
});

describe("aggregate", () => {
  it("sums goals from your perspective across home and away legs", () => {
    const legs: MatchResult[] = [
      { homeId: "opp", awayId: "you", homeGoals: 2, awayGoals: 1, outcome: "home" },
      { homeId: "you", awayId: "opp", homeGoals: 3, awayGoals: 0, outcome: "home" },
    ];
    expect(aggregate(legs, "you")).toEqual({ you: 4, opp: 2 });
  });
});

describe("shootout", () => {
  it("never ends level and is deterministic per rng", () => {
    for (let i = 0; i < 50; i++) {
      const r = shootout(createRng(`pen${i}`));
      expect(r.you).not.toBe(r.opp);
      expect(r.youWin).toBe(r.you > r.opp);
    }
    expect(shootout(createRng("x"))).toEqual(shootout(createRng("x")));
  });
});
