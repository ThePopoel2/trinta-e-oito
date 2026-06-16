import { describe, it, expect } from "vitest";
import { rarityPoints } from "./grid";

describe("rarityPoints", () => {
  it("a barely-known player (sl=1) scores high", () => {
    expect(rarityPoints(1, 70)).toBe(85);
  });

  it("a global superstar (high sl) scores near the floor", () => {
    expect(rarityPoints(120, 90)).toBe(5);
  });

  it("rarer beats more famous", () => {
    expect(rarityPoints(2, 75)).toBeGreaterThan(rarityPoints(50, 75));
  });

  it("falls back to rating when sitelinks are missing", () => {
    // famous (high ovr) => less rare; capped at 60
    expect(rarityPoints(undefined, 90)).toBe(20);
    expect(rarityPoints(undefined, 50)).toBe(60);
  });

  it("always returns within 5..99", () => {
    for (const sl of [undefined, 0, 1, 5, 50, 500]) {
      const r = rarityPoints(sl, 80);
      expect(r).toBeGreaterThanOrEqual(5);
      expect(r).toBeLessThanOrEqual(99);
    }
  });
});
