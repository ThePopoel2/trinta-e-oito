import { describe, it, expect } from "vitest";
import { applyRun, EMPTY_STATS, RunRecord } from "./storage";

function run(partial: Partial<RunRecord>): RunRecord {
  return {
    id: "r",
    dateKey: "2026-06-09",
    mode: "free",
    formation: "4-3-3",
    tier: "NONE",
    won: 20,
    drawn: 8,
    lost: 10,
    points: 68,
    xi: [],
    grid: "",
    prestige: 100,
    squadStrength: 75,
    seed: "seed",
    ts: 0,
    ...partial,
  };
}

describe("applyRun", () => {
  it("counts runs and tiers", () => {
    let s = EMPTY_STATS;
    s = applyRun(s, run({ tier: "CHAMPION" }));
    s = applyRun(s, run({ tier: "PERFECT" }));
    s = applyRun(s, run({ tier: "NONE" }));
    expect(s.runs).toBe(3);
    expect(s.perfect).toBe(1);
    expect(s.champion).toBe(1);
  });

  it("daily streak increments on consecutive days and resets on a gap", () => {
    let s = EMPTY_STATS;
    s = applyRun(s, run({ mode: "daily", dateKey: "2026-06-09" }));
    expect(s.dailyStreak).toBe(1);
    s = applyRun(s, run({ mode: "daily", dateKey: "2026-06-10" }));
    expect(s.dailyStreak).toBe(2);
    // gap (skip the 11th), play the 12th
    s = applyRun(s, run({ mode: "daily", dateKey: "2026-06-12" }));
    expect(s.dailyStreak).toBe(1);
    expect(s.longestDailyStreak).toBe(2);
  });

  it("records the daily outcome by date", () => {
    let s = EMPTY_STATS;
    s = applyRun(s, run({ mode: "daily", dateKey: "2026-06-09", tier: "INVINCIBLE", won: 30, drawn: 8, lost: 0, points: 98 }));
    expect(s.dailyByDate["2026-06-09"].tier).toBe("INVINCIBLE");
    expect(s.dailyByDate["2026-06-09"].points).toBe(98);
  });

  it("does not mutate the previous stats object", () => {
    const s0 = EMPTY_STATS;
    const s1 = applyRun(s0, run({ tier: "PERFECT" }));
    expect(s0.runs).toBe(0);
    expect(s1.runs).toBe(1);
  });
});
