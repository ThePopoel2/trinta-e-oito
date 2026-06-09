import { describe, it, expect } from "vitest";
import { aggregateStrength, chemistry, teamStrengthFromDraft } from "./ratings";
import { DraftPick, SeedPlayer } from "./types";

function player(
  id: string,
  position: SeedPlayer["position"],
  att: number,
  def: number,
  nat = "AZ"
): SeedPlayer {
  return { id, name: id, position, nationality: nat, rating: { ovr: 80, att, def } };
}

describe("aggregateStrength", () => {
  it("weights forwards toward att and keepers toward def", () => {
    const players: SeedPlayer[] = [
      player("gk", "GK", 10, 90),
      player("d1", "DEF", 30, 80),
      player("m1", "MID", 60, 60),
      player("f1", "FWD", 90, 20),
    ];
    const s = aggregateStrength(players);
    expect(s.att).toBeGreaterThan(40);
    expect(s.def).toBeGreaterThan(40);
    expect(s.att).toBeLessThanOrEqual(100);
    expect(s.def).toBeLessThanOrEqual(100);
  });
});

describe("chemistry", () => {
  it("is 0 when nothing is shared", () => {
    const picks: DraftPick[] = [
      { slotId: "a", player: player("p1", "FWD", 80, 20, "AA"), fromClubSeasonId: "c1", clubName: "C1", era: 1990 },
      { slotId: "b", player: player("p2", "MID", 60, 60, "BB"), fromClubSeasonId: "c2", clubName: "C2", era: 2000 },
    ];
    expect(chemistry(picks)).toBe(0);
  });
  it("is 1 when every pair shares a link", () => {
    const picks: DraftPick[] = [
      { slotId: "a", player: player("p1", "FWD", 80, 20, "AA"), fromClubSeasonId: "c1", clubName: "C1", era: 1990 },
      { slotId: "b", player: player("p2", "MID", 60, 60, "AA"), fromClubSeasonId: "c2", clubName: "C2", era: 2000 },
    ];
    expect(chemistry(picks)).toBe(1);
  });
});

describe("teamStrengthFromDraft", () => {
  it("chemistry nudges strength upward", () => {
    const base: DraftPick[] = [
      { slotId: "a", player: player("p1", "FWD", 80, 20, "AA"), fromClubSeasonId: "c1", clubName: "C1", era: 1990 },
      { slotId: "b", player: player("p2", "MID", 60, 60, "BB"), fromClubSeasonId: "c2", clubName: "C2", era: 2000 },
    ];
    const linked: DraftPick[] = [
      { slotId: "a", player: player("p1", "FWD", 80, 20, "AA"), fromClubSeasonId: "c1", clubName: "C1", era: 1990 },
      { slotId: "b", player: player("p2", "MID", 60, 60, "AA"), fromClubSeasonId: "c1", clubName: "C1", era: 1990 },
    ];
    expect(teamStrengthFromDraft(linked).att).toBeGreaterThan(teamStrengthFromDraft(base).att);
  });
});
