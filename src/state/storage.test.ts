import { describe, it, expect } from "vitest";
import { applyRun, normalizeRun, normalizeStats, EMPTY_STATS, RunRecord, Stats } from "./storage";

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

describe("legacy data normalization", () => {
  it("fills prestige/squadStrength/seed missing from pre-v1.1 runs", () => {
    const legacy = {
      id: "old",
      dateKey: "2026-06-09",
      mode: "daily",
      formation: "4-3-3",
      tier: "CHAMPION",
      won: 28,
      drawn: 6,
      lost: 4,
      points: 90,
      xi: [],
      grid: "W".repeat(38),
      ts: 1,
    } as unknown as Partial<RunRecord>;
    const r = normalizeRun(legacy);
    expect(r.prestige).toBe(0);
    expect(r.squadStrength).toBe(0);
    expect(r.seed).toBe("");
    expect(r.points).toBe(90); // existing fields preserved
    expect(() => r.prestige.toLocaleString()).not.toThrow();
  });

  it("fills totalPrestige/bestPrestige missing from pre-v1.1 stats", () => {
    const legacy = { runs: 5, perfect: 1, invincible: 0, champion: 2, dailyStreak: 3 } as unknown as Partial<Stats>;
    const s = normalizeStats(legacy);
    expect(s.totalPrestige).toBe(0);
    expect(s.bestPrestige).toBe(0);
    expect(s.dailyByDate).toEqual({});
    expect(s.runs).toBe(5);
    expect(() => s.totalPrestige.toLocaleString()).not.toThrow();
  });

  it("sanitizes NaN persisted by pre-fix saves (undefined + prestige)", () => {
    const corrupted = { runs: 7, totalPrestige: NaN, bestPrestige: NaN } as unknown as Partial<Stats>;
    const s = normalizeStats(corrupted);
    expect(s.totalPrestige).toBe(0);
    expect(s.bestPrestige).toBe(0);
    expect(s.runs).toBe(7);
  });
});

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
