import { describe, it, expect } from "vitest";
import { createSeasonRun, playRound, finishRun } from "./seasonRun";
import { applyTactic } from "./tactics";
import { DEFAULT_PARAMS, OpponentTeam, TeamStrength } from "./types";

function bank(n: number): OpponentTeam[] {
  const out: OpponentTeam[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      id: `o${i}`,
      name: `O ${i}`,
      strength: { att: 45 + (i % 35), def: 45 + (i % 35) },
      difficultyBand: i < 4 ? "titan" : i < 12 ? "strong" : i < 24 ? "mid" : "weak",
    });
  }
  return out;
}

const YOU: TeamStrength = { att: 80, def: 78 };

function playFull(seed: string, strengthPerRound: (r: number) => TeamStrength) {
  let run = createSeasonRun("you", "You", bank(40), seed);
  for (let r = 0; r < run.schedule.length; r++) {
    run = playRound(run, strengthPerRound(r), DEFAULT_PARAMS).run;
  }
  return run;
}

describe("seasonRun", () => {
  it("plays exactly 38 rounds and the record sums to 38", () => {
    const run = playFull("s1", () => YOU);
    expect(run.matchdays).toHaveLength(38);
    const f = finishRun(run);
    expect(f.yourRow.won + f.yourRow.drawn + f.yourRow.lost).toBe(38);
    expect(f.standings).toHaveLength(20);
  });

  it("is deterministic for the same seed and tactic sequence", () => {
    const a = finishRun(playFull("same", () => YOU));
    const b = finishRun(playFull("same", () => YOU));
    expect(a.yourRow).toEqual(b.yourRow);
    expect(a.tier).toBe(b.tier);
  });

  it("a tactic change in round N does not alter other rounds' randomness", () => {
    const base = playFull("iso", () => YOU);
    const tweaked = playFull("iso", (r) => (r === 10 ? applyTactic(YOU, "attacking") : YOU));
    // every round except 10 must produce identical scorelines
    for (let r = 0; r < 38; r++) {
      if (r === 10) continue;
      expect(tweaked.matchdays[r].yourMatch).toEqual(base.matchdays[r].yourMatch);
    }
  });

  it("attacking yields more total goals than defensive across seeds", () => {
    let attGoals = 0;
    let defGoals = 0;
    for (let i = 0; i < 12; i++) {
      const att = finishRun(playFull(`t${i}`, () => applyTactic(YOU, "attacking")));
      const def = finishRun(playFull(`t${i}`, () => applyTactic(YOU, "defensive")));
      attGoals += att.yourRow.gf + att.yourRow.ga;
      defGoals += def.yourRow.gf + def.yourRow.ga;
    }
    expect(attGoals).toBeGreaterThan(defGoals);
  });
});
