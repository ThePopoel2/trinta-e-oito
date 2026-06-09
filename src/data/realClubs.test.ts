import { describe, it, expect } from "vitest";
import { REAL_CLUB_SEASONS, REAL_OPPONENT_BANK } from "./realClubs";
import { FORMATION_433, newDraft, eligiblePlayers } from "@/engine";

describe("real club-seasons", () => {
  it("has at least 20 club-seasons (enough for a 20-team league)", () => {
    expect(REAL_CLUB_SEASONS.length).toBeGreaterThanOrEqual(20);
  });

  it("every club-season can field a full 4-3-3", () => {
    const state = newDraft(FORMATION_433);
    for (const cs of REAL_CLUB_SEASONS) {
      const byCat = (c: string) => cs.players.filter((p) => p.position === c).length;
      expect(byCat("GK"), cs.id).toBeGreaterThanOrEqual(1);
      expect(byCat("DEF"), cs.id).toBeGreaterThanOrEqual(4);
      expect(byCat("MID"), cs.id).toBeGreaterThanOrEqual(3);
      expect(byCat("FWD"), cs.id).toBeGreaterThanOrEqual(3);
      expect(eligiblePlayers(cs, state).length, cs.id).toBeGreaterThanOrEqual(11);
    }
  });

  it("all ratings are in valid ranges", () => {
    for (const cs of REAL_CLUB_SEASONS) {
      for (const p of cs.players) {
        expect(p.rating.ovr, p.name).toBeGreaterThanOrEqual(40);
        expect(p.rating.ovr, p.name).toBeLessThanOrEqual(99);
        expect(p.rating.att).toBeGreaterThanOrEqual(5);
        expect(p.rating.att).toBeLessThanOrEqual(99);
        expect(p.rating.def).toBeGreaterThanOrEqual(5);
        expect(p.rating.def).toBeLessThanOrEqual(99);
      }
    }
  });

  it("no duplicate player names within a club-season", () => {
    for (const cs of REAL_CLUB_SEASONS) {
      const names = cs.players.map((p) => p.name);
      expect(new Set(names).size, cs.id).toBe(names.length);
    }
  });

  it("contains real, recognizable players (real data is wired)", () => {
    const allNames = REAL_CLUB_SEASONS.flatMap((cs) => cs.players.map((p) => p.name));
    expect(allNames).toContain("Lionel Messi");
    expect(allNames).toContain("Zinedine Zidane");
    expect(allNames).toContain("Paolo Maldini");
  });

  it("includes J-League club-seasons with a conservative rating ceiling", () => {
    const j1 = REAL_CLUB_SEASONS.filter((cs) => cs.league === "J1 League");
    expect(j1.length).toBeGreaterThanOrEqual(3);
    // J1 is era-normalized below the big-5 peak: no J1 player rated above 84.
    for (const cs of j1) for (const p of cs.players) expect(p.rating.ovr).toBeLessThanOrEqual(84);
  });

  it("covers all six leagues", () => {
    const leagues = new Set(REAL_CLUB_SEASONS.map((cs) => cs.league));
    for (const l of ["Premier League", "La Liga", "Serie A", "Bundesliga", "Ligue 1", "J1 League"])
      expect(leagues).toContain(l);
  });

  it("opponent bank mirrors the club-seasons and has difficulty bands", () => {
    expect(REAL_OPPONENT_BANK.length).toBe(REAL_CLUB_SEASONS.length);
    for (const o of REAL_OPPONENT_BANK) {
      expect(["weak", "mid", "strong", "titan"]).toContain(o.difficultyBand);
    }
  });
});
