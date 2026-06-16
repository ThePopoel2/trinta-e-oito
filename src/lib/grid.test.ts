import { describe, it, expect } from "vitest";
import { rarityPoints } from "./grid";
import { buildIndex } from "./grid";
import { cellMatch, cellCount, type GridCol } from "./grid";
import type { ClubSeason, SeedPlayer } from "@/engine";

function pl(name: string, nationality: string, ovr: number, sl?: number): SeedPlayer {
  return { id: name, name, position: "MID", nationality, rating: { ovr, att: ovr, def: ovr }, ...(sl != null ? { sl } : {}) } as SeedPlayer;
}
function cs(clubName: string, seasonLabel: string, players: SeedPlayer[]): ClubSeason {
  return { id: `${clubName}-${seasonLabel}`, clubName, seasonLabel, era: 2010, finalPosition: 1, players, league: "Test League" };
}

const SEASONS: ClubSeason[] = [
  cs("Arsenal", "2003-04", [pl("Thierry Henry", "France", 92, 200), pl("Robert Pirès", "France", 86, 60)]),
  cs("Arsenal", "2004-05", [pl("Thierry Henry", "France", 91, 200), pl("Cesc Fàbregas", "Spain", 80, 90)]),
  cs("Barcelona", "2010-11", [pl("Cesc Fàbregas", "Spain", 86, 90), pl("Lionel Messi", "Argentina", 95, 300)]),
];

describe("rarityPoints", () => {
  it("a barely-known player (sl=1) scores high", () => {
    expect(rarityPoints(1, 70)).toBe(85);
  });

  it("a global superstar (high sl) scores near the floor", () => {
    expect(rarityPoints(120, 90)).toBe(5);
  });

  it("rarer beats more famous", () => {
    expect(rarityPoints(2, 75)).toBeGreaterThan(rarityPoints(50, 75));
  });

  it("falls back to rating when sitelinks are missing", () => {
    // famous (high ovr) => less rare; capped at 60
    expect(rarityPoints(undefined, 90)).toBe(20);
    expect(rarityPoints(undefined, 50)).toBe(60);
  });

  it("always returns within 5..99", () => {
    for (const sl of [undefined, 0, 1, 5, 50, 500]) {
      const r = rarityPoints(sl, 80);
      expect(r).toBeGreaterThanOrEqual(5);
      expect(r).toBeLessThanOrEqual(99);
    }
  });
});

describe("buildIndex", () => {
  const idx = buildIndex(SEASONS);

  it("maps a player to every club he appeared for", () => {
    expect(idx.playerClubs.get("cesc fabregas")).toEqual(new Set(["arsenal", "barcelona"]));
  });

  it("records club membership in both directions", () => {
    expect(idx.clubMembers.get("arsenal")?.has("thierry henry")).toBe(true);
  });

  it("counts squad-seasons per club", () => {
    expect(idx.clubSeasonCount.get("arsenal")).toBe(2);
    expect(idx.clubSeasonCount.get("barcelona")).toBe(1);
  });

  it("stores nationality and a diacritic-correct display name", () => {
    expect(idx.nationOf.get("cesc fabregas")).toBe("Spain");
    expect(idx.display.get("cesc fabregas")).toBe("Cesc Fàbregas");
  });

  it("counts distinct players per nation", () => {
    expect(idx.nationCount.get("France")).toBe(2); // Henry, Pirès
    expect(idx.nationCount.get("Spain")).toBe(1);  // Fàbregas (once, deduped)
  });

  it("assigns rarity from the player's max sitelinks", () => {
    // Messi (sl 300) is the least rare in the set
    const messi = idx.rarity.get("lionel messi")!;
    const pires = idx.rarity.get("robert pires")!;
    expect(pires).toBeGreaterThan(messi);
  });
});

describe("cellMatch / cellCount", () => {
  const idx = buildIndex(SEASONS);
  const barcaCol: GridCol = { kind: "club", slug: "barcelona", label: "Barcelona" };
  const spainCol: GridCol = { kind: "nation", nation: "Spain", label: "Spain" };
  const franceCol: GridCol = { kind: "nation", nation: "France", label: "France" };

  it("accepts a player who satisfies both axes (Arsenal × Barcelona = Fàbregas)", () => {
    expect(cellMatch(idx, "cesc fabregas", "arsenal", barcaCol)).toBe(true);
  });

  it("rejects a player missing the row club (Henry never played Barcelona)", () => {
    expect(cellMatch(idx, "thierry henry", "barcelona", spainCol)).toBe(false);
  });

  it("rejects a player of the wrong nationality (Arsenal × Spain ≠ Henry)", () => {
    expect(cellMatch(idx, "thierry henry", "arsenal", spainCol)).toBe(false);
  });

  it("rejects an unknown player", () => {
    expect(cellMatch(idx, "nobody", "arsenal", franceCol)).toBe(false);
  });

  it("counts all valid players in a cell (Arsenal × France = Henry + Pirès)", () => {
    expect(cellCount(idx, "arsenal", franceCol)).toBe(2);
  });
});
