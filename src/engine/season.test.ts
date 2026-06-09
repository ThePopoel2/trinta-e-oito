import { describe, it, expect } from "vitest";
import { drawOpponents, buildSchedule, simulateSeason } from "./season";
import { DEFAULT_PARAMS, OpponentTeam, TeamStrength } from "./types";
import { createRng } from "./rng";

function bank(n: number): OpponentTeam[] {
  const out: OpponentTeam[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      id: `opp${i}`,
      name: `Opp ${i}`,
      strength: { att: 40 + (i % 40), def: 40 + (i % 40) },
      difficultyBand: i < 4 ? "titan" : i < 12 ? "strong" : i < 24 ? "mid" : "weak",
    });
  }
  return out;
}

describe("drawOpponents", () => {
  it("draws exactly 19 distinct opponents", () => {
    const rng = createRng("s");
    const drawn = drawOpponents(bank(40), rng, 19);
    expect(drawn).toHaveLength(19);
    expect(new Set(drawn.map((d) => d.id)).size).toBe(19);
  });
});

describe("buildSchedule", () => {
  it("produces 38 fixtures, 19 home and 19 away for you", () => {
    const opps = bank(40).slice(0, 19);
    const fx = buildSchedule("you", opps);
    expect(fx).toHaveLength(38);
    expect(fx.filter((f) => f.homeId === "you")).toHaveLength(19);
    expect(fx.filter((f) => f.awayId === "you")).toHaveLength(19);
  });
});

describe("simulateSeason", () => {
  it("your row has played 38 and standings has 20 teams", () => {
    const you: TeamStrength = { att: 75, def: 72 };
    const res = simulateSeason(you, "you", "Your XI", bank(40), "seed-1", DEFAULT_PARAMS);
    expect(res.standings).toHaveLength(20);
    expect(res.yourRow.played).toBe(38);
    expect(res.results.length).toBe(38); // your matches only (for the 38-cell tracker)
  });

  it("is deterministic for the same seed", () => {
    const you: TeamStrength = { att: 75, def: 72 };
    const a = simulateSeason(you, "you", "Your XI", bank(40), "seed-x", DEFAULT_PARAMS);
    const b = simulateSeason(you, "you", "Your XI", bank(40), "seed-x", DEFAULT_PARAMS);
    expect(a.yourRow.points).toBe(b.yourRow.points);
    expect(a.tier).toBe(b.tier);
  });

  it("a crushing favourite usually wins the title (across seeds)", () => {
    const monster: TeamStrength = { att: 99, def: 99 };
    // Genuinely weak bank (strengths 35..54) so the favourite is truly dominant.
    const weakBank: OpponentTeam[] = [];
    for (let i = 0; i < 30; i++) {
      weakBank.push({
        id: `w${i}`,
        name: `W ${i}`,
        strength: { att: 35 + (i % 20), def: 35 + (i % 20) },
        difficultyBand: i < 3 ? "titan" : i < 10 ? "strong" : i < 20 ? "mid" : "weak",
      });
    }
    let titles = 0;
    for (let s = 0; s < 10; s++) {
      const res = simulateSeason(monster, "you", "Your XI", weakBank, `m-${s}`, DEFAULT_PARAMS);
      if (res.tier !== "NONE") titles++;
    }
    expect(titles).toBeGreaterThanOrEqual(7);
  });

  it("tier is PERFECT only when you win all 38", () => {
    const you: TeamStrength = { att: 75, def: 72 };
    const res = simulateSeason(you, "you", "Your XI", bank(40), "seed-1", DEFAULT_PARAMS);
    if (res.tier === "PERFECT") {
      expect(res.yourRow.won).toBe(38);
      expect(res.yourRow.lost).toBe(0);
      expect(res.yourRow.drawn).toBe(0);
    }
  });
});
