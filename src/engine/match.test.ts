import { describe, it, expect } from "vitest";
import {
  poissonPmf,
  dixonColesTau,
  strengthToLambdas,
  scoreMatrix,
  sampleScore,
  simulateMatch,
} from "./match";
import { DEFAULT_PARAMS, TeamStrength } from "./types";

describe("poissonPmf", () => {
  it("matches known values", () => {
    expect(poissonPmf(0, 1)).toBeCloseTo(0.36788, 4);
    expect(poissonPmf(1, 1)).toBeCloseTo(0.36788, 4);
    expect(poissonPmf(2, 2)).toBeCloseTo(0.27067, 4);
  });
  it("sums to ~1 over a wide range", () => {
    let s = 0;
    for (let k = 0; k <= 30; k++) s += poissonPmf(k, 2.5);
    expect(s).toBeCloseTo(1, 5);
  });
});

describe("dixonColesTau", () => {
  it("applies corrections to the four low cells only", () => {
    const l = 1.4,
      m = 1.1,
      rho = -0.06;
    expect(dixonColesTau(0, 0, l, m, rho)).toBeCloseTo(1 - l * m * rho, 10);
    expect(dixonColesTau(0, 1, l, m, rho)).toBeCloseTo(1 + l * rho, 10);
    expect(dixonColesTau(1, 0, l, m, rho)).toBeCloseTo(1 + m * rho, 10);
    expect(dixonColesTau(1, 1, l, m, rho)).toBeCloseTo(1 - rho, 10);
    expect(dixonColesTau(2, 3, l, m, rho)).toBe(1);
  });
});

describe("strengthToLambdas", () => {
  it("equal average teams give home edge", () => {
    const t: TeamStrength = { att: 50, def: 50 };
    const { lambda, mu } = strengthToLambdas(t, t, DEFAULT_PARAMS);
    expect(lambda).toBeGreaterThan(mu);
    expect(mu).toBeCloseTo(Math.exp(DEFAULT_PARAMS.base), 6);
  });
  it("stronger attack raises lambda", () => {
    const strong: TeamStrength = { att: 90, def: 90 };
    const weak: TeamStrength = { att: 30, def: 30 };
    const { lambda } = strengthToLambdas(strong, weak, DEFAULT_PARAMS);
    expect(lambda).toBeGreaterThan(2);
  });
});

describe("scoreMatrix", () => {
  it("is a normalized distribution", () => {
    const m = scoreMatrix(1.5, 1.2, DEFAULT_PARAMS);
    let s = 0;
    for (const row of m)
      for (const c of row) {
        expect(c).toBeGreaterThanOrEqual(0);
        s += c;
      }
    expect(s).toBeCloseTo(1, 6);
  });
});

describe("sampleScore", () => {
  it("u=0 returns 0-0", () => {
    const m = scoreMatrix(1.5, 1.2, DEFAULT_PARAMS);
    expect(sampleScore(m, 0)).toEqual({ home: 0, away: 0 });
  });
  it("u near 1 returns a high cell", () => {
    const m = scoreMatrix(1.5, 1.2, DEFAULT_PARAMS);
    const s = sampleScore(m, 0.999999);
    expect(s.home + s.away).toBeGreaterThan(0);
  });
});

describe("simulateMatch", () => {
  it("returns a coherent outcome", () => {
    const home: TeamStrength = { att: 70, def: 65 };
    const away: TeamStrength = { att: 50, def: 50 };
    const r = simulateMatch("H", "A", home, away, DEFAULT_PARAMS, 0.42);
    expect(r.homeId).toBe("H");
    const expected =
      r.homeGoals > r.awayGoals ? "home" : r.homeGoals < r.awayGoals ? "away" : "draw";
    expect(r.outcome).toBe(expected);
  });
});
