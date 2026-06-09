import { describe, it, expect } from "vitest";
import { createRng } from "./rng";

describe("createRng", () => {
  it("produces values in [0,1)", () => {
    const rng = createRng("seed-a");
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("is deterministic for the same seed", () => {
    const a = createRng("seed-x");
    const b = createRng("seed-x");
    const seqA = [a(), a(), a(), a()];
    const seqB = [b(), b(), b(), b()];
    expect(seqA).toEqual(seqB);
  });

  it("differs across seeds", () => {
    const a = createRng("seed-1");
    const b = createRng("seed-2");
    expect(a()).not.toEqual(b());
  });

  it("is roughly uniform (mean near 0.5)", () => {
    const rng = createRng("uniformity");
    let sum = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) sum += rng();
    expect(Math.abs(sum / n - 0.5)).toBeLessThan(0.02);
  });
});
