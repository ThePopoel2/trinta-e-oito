import { describe, it, expect } from "vitest";
import { availability, outputScore, keeperScore, teamQuality } from "./rating.mjs";

describe("availability", () => {
  it("is 1 for an ever-present starter and scales down", () => {
    expect(availability(38, 38)).toBeCloseTo(1, 2);
    expect(availability(19, 38)).toBeCloseTo(0.5, 2);
    expect(availability(0, 38)).toBe(0);
  });
  it("clamps above a full season and guards bad inputs", () => {
    expect(availability(45, 38)).toBe(1);
    expect(availability(10, 0)).toBe(0);
    expect(availability(null, 38)).toBe(0);
  });
});

describe("outputScore", () => {
  it("rewards a prolific forward and floors a barren one", () => {
    expect(outputScore("FWD", 28, 8, 34)).toBeGreaterThan(0.85);
    expect(outputScore("FWD", 2, 1, 30)).toBeLessThan(0.2);
  });
  it("uses a lower benchmark for midfielders", () => {
    expect(outputScore("MID", 12, 10, 34)).toBeGreaterThan(0.85);
  });
  it("treats defender output as a small bonus only", () => {
    expect(outputScore("DEF", 5, 2, 34)).toBeLessThan(0.35);
    expect(outputScore("DEF", 0, 0, 34)).toBe(0);
  });
  it("falls back to goals-only when assists are null", () => {
    expect(outputScore("FWD", 20, null, 34)).toBeGreaterThan(0.5);
  });
});

describe("keeperScore", () => {
  it("uses the player's own clean-sheet rate when present", () => {
    expect(keeperScore(20, 38, null)).toBeGreaterThan(0.85);
    expect(keeperScore(3, 38, null)).toBeLessThan(0.3);
  });
  it("falls back to the team rate when player clean sheets are null", () => {
    expect(keeperScore(null, 38, 0.5)).toBeGreaterThan(0.85);
  });
  it("is 0 with no signal at all", () => {
    expect(keeperScore(null, 38, null)).toBe(0);
  });
});

describe("teamQuality", () => {
  it("rewards a strong defensive record", () => {
    const strong = { cleanSheetRate: 0.5, goalsConcededPerGame: 0.7, tablePosition: 1, tableSize: 20 };
    expect(teamQuality("DEF", strong)).toBeGreaterThan(0.8);
  });
  it("punishes a leaky relegation side", () => {
    const weak = { cleanSheetRate: 0.05, goalsConcededPerGame: 2.2, tablePosition: 19, tableSize: 20 };
    expect(teamQuality("DEF", weak)).toBeLessThan(0.3);
  });
  it("returns a neutral 0.5 when no defensive data exists", () => {
    expect(teamQuality("DEF", null)).toBe(0.5);
  });
});
