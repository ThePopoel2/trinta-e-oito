import { describe, it, expect } from "vitest";
import { prestigeScore, underdogMultiplier } from "./rarity";

describe("underdogMultiplier", () => {
  it("rewards weaker squads and clamps", () => {
    expect(underdogMultiplier(53)).toBeCloseTo(2.0, 1);
    expect(underdogMultiplier(75)).toBeCloseTo(1.0, 2);
    expect(underdogMultiplier(30)).toBe(3); // clamped high
    expect(underdogMultiplier(99)).toBe(0.4); // clamped low
  });
});

describe("prestigeScore", () => {
  it("a weaker squad earns more for the same result", () => {
    const weak = prestigeScore("PERFECT", 114, 60);
    const strong = prestigeScore("PERFECT", 114, 88);
    expect(weak).toBeGreaterThan(strong);
  });

  it("better tiers are worth more at equal strength", () => {
    expect(prestigeScore("PERFECT", 114, 75)).toBeGreaterThan(prestigeScore("INVINCIBLE", 100, 75));
    expect(prestigeScore("CHAMPION", 90, 75)).toBeGreaterThan(prestigeScore("NONE", 60, 75));
  });

  it("an underdog 38-0 can beat a stacked title run", () => {
    const underdogPerfect = prestigeScore("PERFECT", 114, 58);
    const stackedChampion = prestigeScore("CHAMPION", 95, 90);
    expect(underdogPerfect).toBeGreaterThan(stackedChampion);
  });
});
