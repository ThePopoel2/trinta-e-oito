import { describe, it, expect } from "vitest";
import { canAfford, remainingBudget, BUDGET_DEFAULT, MIN_PLAYER_COST } from "./budget";
import { DraftPick, SeedPlayer } from "./types";

function pick(ovr: number): DraftPick {
  const player: SeedPlayer = { id: `p${ovr}`, name: "P", position: "MID", nationality: "X", rating: { ovr, att: 50, def: 50 } };
  return { slotId: "s", player, fromClubSeasonId: "c", clubName: "C", era: 2000 };
}

describe("budget draft", () => {
  it("tracks remaining budget", () => {
    expect(remainingBudget(880, [pick(90), pick(70)])).toBe(720);
  });

  it("blocks picks that would brick the remaining slots", () => {
    // 10 picks done at 80 each = 800 spent, 80 left, 1 slot left: can afford up to 80
    const picks = Array.from({ length: 10 }, () => pick(80));
    expect(canAfford(880, picks, 11, 80)).toBe(true);
    expect(canAfford(880, picks, 11, 81)).toBe(false);
  });

  it("reserves minimum cost for every unfilled slot", () => {
    // nothing picked, 11 slots: max first pick = 880 - 10*50 = 380 (any star fits)
    expect(canAfford(BUDGET_DEFAULT, [], 11, 97)).toBe(true);
    // tight budget: 561 total, 11 slots -> first pick max = 561 - 500 = 61
    expect(canAfford(561, [], 11, 61)).toBe(true);
    expect(canAfford(561, [], 11, 62)).toBe(false);
    expect(MIN_PLAYER_COST).toBe(50);
  });
});
