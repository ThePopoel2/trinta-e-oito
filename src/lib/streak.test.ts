import { describe, it, expect } from "vitest";
import { currentStreak } from "./streak";
import { DailyOutcome } from "@/state/storage";

const day = (tier: "PERFECT" | "CHAMPION" | "NONE" = "CHAMPION"): DailyOutcome => ({
  tier,
  won: 30,
  drawn: 4,
  lost: 4,
  points: 94,
});

describe("currentStreak", () => {
  it("counts consecutive days ending today", () => {
    const byDate = { "2026-06-09": day(), "2026-06-10": day(), "2026-06-11": day() };
    expect(currentStreak(byDate, "2026-06-11")).toBe(3);
  });

  it("an unplayed today does not break the chain yet", () => {
    const byDate = { "2026-06-09": day(), "2026-06-10": day() };
    expect(currentStreak(byDate, "2026-06-11")).toBe(2);
  });

  it("a missed day resets to zero", () => {
    const byDate = { "2026-06-08": day(), "2026-06-09": day() };
    expect(currentStreak(byDate, "2026-06-11")).toBe(0);
  });

  it("crosses month boundaries", () => {
    const byDate = { "2026-05-31": day(), "2026-06-01": day() };
    expect(currentStreak(byDate, "2026-06-01")).toBe(2);
  });
});
