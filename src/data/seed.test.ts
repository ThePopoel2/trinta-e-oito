import { describe, it, expect } from "vitest";
import { CLUB_SEASONS, OPPONENT_BANK } from "./seed";
import { FORMATION_433, newDraft, eligiblePlayers } from "@/engine";

describe("seed data", () => {
  it("every club-season can field a full 4-3-3", () => {
    const state = newDraft(FORMATION_433);
    for (const cs of CLUB_SEASONS) {
      const byCat = (c: string) => cs.players.filter((p) => p.position === c).length;
      expect(byCat("GK")).toBeGreaterThanOrEqual(1);
      expect(byCat("DEF")).toBeGreaterThanOrEqual(4);
      expect(byCat("MID")).toBeGreaterThanOrEqual(3);
      expect(byCat("FWD")).toBeGreaterThanOrEqual(3);
      expect(eligiblePlayers(cs, state).length).toBeGreaterThanOrEqual(11);
    }
  });

  it("opponent bank has all four difficulty bands and >= 24 teams", () => {
    expect(OPPONENT_BANK.length).toBeGreaterThanOrEqual(24);
    const bands = new Set(OPPONENT_BANK.map((o) => o.difficultyBand));
    expect(bands).toEqual(new Set(["weak", "mid", "strong", "titan"]));
  });

  it("uses no real club names (fictional only)", () => {
    const realNames = ["Arsenal", "Barcelona", "Milan", "Bayern", "Madrid", "Juventus"];
    for (const cs of CLUB_SEASONS)
      for (const real of realNames) expect(cs.clubName).not.toContain(real);
  });
});
