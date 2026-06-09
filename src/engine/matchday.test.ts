import { describe, it, expect } from "vitest";
import { doubleRoundRobin, simulateSeasonByMatchday } from "./matchday";
import { DEFAULT_PARAMS, OpponentTeam, TeamStrength } from "./types";

function bank(n: number): OpponentTeam[] {
  const out: OpponentTeam[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      id: `opp${i}`,
      name: `Opp ${i}`,
      strength: { att: 45 + (i % 35), def: 45 + (i % 35) },
      difficultyBand: i < 4 ? "titan" : i < 12 ? "strong" : i < 24 ? "mid" : "weak",
    });
  }
  return out;
}

describe("doubleRoundRobin", () => {
  it("produces 38 rounds of 10 matches for 20 teams", () => {
    const ids = Array.from({ length: 20 }, (_, i) => `t${i}`);
    const sched = doubleRoundRobin(ids);
    expect(sched).toHaveLength(38);
    for (const round of sched) expect(round).toHaveLength(10);
  });

  it("each team plays exactly once per round", () => {
    const ids = Array.from({ length: 20 }, (_, i) => `t${i}`);
    const sched = doubleRoundRobin(ids);
    for (const round of sched) {
      const seen = new Set<string>();
      for (const m of round) {
        expect(seen.has(m.homeId)).toBe(false);
        expect(seen.has(m.awayId)).toBe(false);
        seen.add(m.homeId);
        seen.add(m.awayId);
      }
      expect(seen.size).toBe(20);
    }
  });

  it("every team plays every other team exactly twice across the season", () => {
    const ids = Array.from({ length: 20 }, (_, i) => `t${i}`);
    const sched = doubleRoundRobin(ids);
    const counts = new Map<string, number>();
    for (const round of sched)
      for (const m of round) {
        const key = [m.homeId, m.awayId].sort().join("|");
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    // 20 teams -> 190 unique pairs, each meeting twice
    expect(counts.size).toBe(190);
    for (const c of counts.values()) expect(c).toBe(2);
  });
});

describe("simulateSeasonByMatchday", () => {
  const you: TeamStrength = { att: 80, def: 78 };

  it("returns 38 matchdays, each with your match and a 20-row table", () => {
    const s = simulateSeasonByMatchday(you, "you", "Your XI", bank(40), "seed-1", DEFAULT_PARAMS);
    expect(s.matchdays).toHaveLength(38);
    for (const md of s.matchdays) {
      expect(md.matches).toHaveLength(10);
      expect(md.standings).toHaveLength(20);
      expect(md.yourMatch.homeId === "you" || md.yourMatch.awayId === "you").toBe(true);
    }
  });

  it("your games-played increases by exactly 1 each matchday", () => {
    const s = simulateSeasonByMatchday(you, "you", "Your XI", bank(40), "seed-2", DEFAULT_PARAMS);
    s.matchdays.forEach((md, i) => {
      const yourRow = md.standings.find((r) => r.teamId === "you")!;
      expect(yourRow.played).toBe(i + 1);
    });
    expect(s.yourRow.played).toBe(38);
  });

  it("final standings, tier and record are internally consistent", () => {
    const s = simulateSeasonByMatchday(you, "you", "Your XI", bank(40), "seed-3", DEFAULT_PARAMS);
    expect(s.yourRow.won + s.yourRow.drawn + s.yourRow.lost).toBe(38);
    if (s.tier === "PERFECT") expect(s.yourRow.won).toBe(38);
    if (s.tier === "INVINCIBLE") expect(s.yourRow.lost).toBe(0);
  });

  it("is deterministic for the same seed", () => {
    const a = simulateSeasonByMatchday(you, "you", "Your XI", bank(40), "seed-x", DEFAULT_PARAMS);
    const b = simulateSeasonByMatchday(you, "you", "Your XI", bank(40), "seed-x", DEFAULT_PARAMS);
    expect(a.yourRow.points).toBe(b.yourRow.points);
    expect(a.tier).toBe(b.tier);
  });
});
