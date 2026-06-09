import { describe, it, expect } from "vitest";
import { buildTimeline, goalMinute, pickScorer, minuteLabel } from "./timeline";
import { SeedPlayer } from "./types";
import { createRng } from "./rng";

function p(name: string, position: SeedPlayer["position"], att: number): SeedPlayer {
  return { id: name, name, position, nationality: "X", rating: { ovr: 80, att, def: 50 } };
}

const home = [p("Keeper", "GK", 10), p("Back", "DEF", 30), p("Mid", "MID", 70), p("Striker", "FWD", 95)];
const away = [p("OppGK", "GK", 10), p("OppFwd", "FWD", 90)];

describe("goalMinute", () => {
  it("always returns a minute in 1..90", () => {
    const rng = createRng("m");
    for (let i = 0; i < 500; i++) {
      const m = goalMinute(rng);
      expect(m).toBeGreaterThanOrEqual(1);
      expect(m).toBeLessThanOrEqual(90);
    }
  });

  it("skews late: more goals in 46-90 than 1-45", () => {
    const rng = createRng("skew");
    let first = 0,
      second = 0;
    for (let i = 0; i < 4000; i++) {
      if (goalMinute(rng) <= 45) first++;
      else second++;
    }
    expect(second).toBeGreaterThan(first);
  });
});

describe("pickScorer", () => {
  it("forwards score far more often than defenders", () => {
    const rng = createRng("s");
    const tally: Record<string, number> = {};
    for (let i = 0; i < 2000; i++) {
      const who = pickScorer(home, rng);
      tally[who] = (tally[who] ?? 0) + 1;
    }
    expect((tally["Striker"] ?? 0)).toBeGreaterThan(tally["Back"] ?? 0);
    expect((tally["Striker"] ?? 0)).toBeGreaterThan(tally["Keeper"] ?? 0);
  });
});

describe("buildTimeline", () => {
  it("produces one event per goal, sorted, consistent with the scoreline", () => {
    const tl = buildTimeline(3, 1, home, away, createRng("t"));
    expect(tl).toHaveLength(4);
    expect(tl.filter((e) => e.side === "home")).toHaveLength(3);
    expect(tl.filter((e) => e.side === "away")).toHaveLength(1);
    for (let i = 1; i < tl.length; i++) expect(tl[i].minute).toBeGreaterThanOrEqual(tl[i - 1].minute);
  });

  it("is deterministic for the same seed", () => {
    const a = buildTimeline(2, 2, home, away, createRng("z"));
    const b = buildTimeline(2, 2, home, away, createRng("z"));
    expect(a).toEqual(b);
  });

  it("0-0 yields no events", () => {
    expect(buildTimeline(0, 0, home, away, createRng("n"))).toHaveLength(0);
  });

  it("minuteLabel renders stoppage time", () => {
    expect(minuteLabel({ minute: 90, stoppage: 2, side: "home", scorer: "x" })).toBe("90+2'");
    expect(minuteLabel({ minute: 23, stoppage: 0, side: "home", scorer: "x" })).toBe("23'");
  });
});
