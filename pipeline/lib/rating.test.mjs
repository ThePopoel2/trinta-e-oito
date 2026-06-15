import { describe, it, expect } from "vitest";
import { availability, outputScore } from "./rating.mjs";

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
