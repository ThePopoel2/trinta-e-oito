import { describe, it, expect } from "vitest";
import { rarityPoints, buildIndex, cellMatch, cellCount, generateGrid, gridSolvable, searchPlayers, type GridCol, type DailyGrid, type Suggestion } from "./grid";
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

  it("rarity uses the player's max sitelinks across seasons", () => {
    const seasons = [
      cs("Foo", "2010", [pl("Test Player", "France", 80, 50)]),
      cs("Foo", "2011", [pl("Test Player", "France", 82, 200)]),
    ];
    const i = buildIndex(seasons);
    expect(i.rarity.get("test player")).toBe(rarityPoints(200, 82));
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

// A fixture large enough to be solvable under relaxed thresholds.
function bigFixture(): ClubSeason[] {
  const out: ClubSeason[] = [];
  const clubs = ["Alpha", "Bravo", "Charlie", "Delta"];
  const nations = ["Aland", "Brazlandia", "Carpathia"];
  for (const club of clubs) {
    for (let yr = 0; yr < 3; yr++) {
      const players: SeedPlayer[] = [];
      // every club fields one player of each nationality each season
      for (const nat of nations) {
        players.push(pl(`${club} ${nat} ${yr}a`, nat, 80, 10));
        players.push(pl(`${club} ${nat} ${yr}b`, nat, 78, 30));
      }
      out.push(cs(club, `20${10 + yr}`, players));
    }
  }
  return out;
}

describe("generateGrid", () => {
  const idx = buildIndex(bigFixture());
  const opts = { minClubSeasons: 3, minNationPlayers: 6, minCell: 2, tries: 400 };

  it("is deterministic: same date -> identical grid", () => {
    const a = generateGrid(idx, "2026-06-15", opts);
    const b = generateGrid(idx, "2026-06-15", opts);
    expect(b).toEqual(a);
  });

  it("varies across dates (not a fixed grid)", () => {
    const dates = ["2026-01-01","2026-02-02","2026-03-03","2026-04-04","2026-05-05","2026-06-06","2026-07-07","2026-08-08","2026-09-09","2026-10-10"];
    const seen = new Set(dates.map((d) => JSON.stringify(generateGrid(idx, d, opts))));
    expect(seen.size).toBeGreaterThanOrEqual(2);
  });

  it("returns 3 rows (clubs) and 3 columns", () => {
    const g = generateGrid(idx, "2026-06-15", opts);
    expect(g.rows).toHaveLength(3);
    expect(g.cols).toHaveLength(3);
  });

  it("every cell is solvable (>= minCell players)", () => {
    const g: DailyGrid = generateGrid(idx, "2026-06-15", opts);
    for (const r of g.rows) for (const c of g.cols) {
      expect(cellCount(idx, r.slug, c)).toBeGreaterThanOrEqual(2);
    }
  });

  it("a club column is never equal to a row club (no trivial cell)", () => {
    const g = generateGrid(idx, "2026-06-15", opts);
    const rowSlugs = new Set(g.rows.map((r) => r.slug));
    for (const c of g.cols) if (c.kind === "club") expect(rowSlugs.has(c.slug)).toBe(false);
  });
});

describe("gridSolvable", () => {
  const idx = buildIndex(bigFixture());
  const opts = { minClubSeasons: 3, minNationPlayers: 6, minCell: 2, tries: 400 };

  it("is true for a generator-produced grid", () => {
    const g = generateGrid(idx, "2026-06-15", opts);
    expect(gridSolvable(idx, g)).toBe(true);
  });

  it("is false for a hand-built grid with an unsolvable cell", () => {
    // Alpha × Carpathia is fine, but a nonexistent nation column makes a cell empty.
    const grid: DailyGrid = {
      dateKey: "x",
      rows: [
        { slug: "alpha", label: "Alpha" },
        { slug: "bravo", label: "Bravo" },
        { slug: "charlie", label: "Charlie" },
      ],
      cols: [
        { kind: "nation", nation: "Aland", label: "Aland" },
        { kind: "nation", nation: "Brazlandia", label: "Brazlandia" },
        { kind: "nation", nation: "Nowhereland", label: "Nowhereland" }, // no players => empty cells
      ],
    };
    expect(gridSolvable(idx, grid)).toBe(false);
  });

  it("is false when rows or cols length != 3", () => {
    const okCols: GridCol[] = [
      { kind: "nation", nation: "Aland", label: "Aland" },
      { kind: "nation", nation: "Brazlandia", label: "Brazlandia" },
      { kind: "nation", nation: "Carpathia", label: "Carpathia" },
    ];
    expect(gridSolvable(idx, {
      dateKey: "x",
      rows: [{ slug: "alpha", label: "Alpha" }, { slug: "bravo", label: "Bravo" }],
      cols: okCols,
    })).toBe(false);
    expect(gridSolvable(idx, {
      dateKey: "x",
      rows: [{ slug: "alpha", label: "Alpha" }, { slug: "bravo", label: "Bravo" }, { slug: "charlie", label: "Charlie" }],
      cols: okCols.slice(0, 2),
    })).toBe(false);
  });
});

// A deliberately SPARSE fixture: most club pairs share no players, so blind
// random 3x3 selection almost never solves. Only the two "hub" clubs intersect
// every other club, and a handful of nationalities are well-represented. A
// fully-solvable grid exists (e.g. rows including the hubs) but the generator
// must TARGET it rather than stumble onto it.
function sparseFixture(): ClubSeason[] {
  const out: ClubSeason[] = [];
  const hubs = ["Hub1", "Hub2"];
  const spokes = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"];
  const nations = ["Nat1", "Nat2", "Nat3", "Nat4"];

  // Hubs: large, multi-season rosters covering every nation -> intersect everyone.
  for (const hub of hubs) {
    for (let yr = 0; yr < 4; yr++) {
      const players: SeedPlayer[] = [];
      for (const nat of nations) {
        // shared "transfer" players that also appear at spokes (named per spoke)
        for (const sp of spokes) players.push(pl(`${sp} ${nat} shared`, nat, 80, 20));
        players.push(pl(`${hub} ${nat} ${yr}`, nat, 82, 25));
      }
      out.push(cs(hub, `20${10 + yr}`, players));
    }
  }

  // Spokes: small rosters. Each spoke only shares the "shared" players (which the
  // hubs also have) — spokes do NOT intersect each other, so spoke×spoke cells are empty.
  for (const sp of spokes) {
    for (let yr = 0; yr < 3; yr++) {
      const players: SeedPlayer[] = [];
      for (const nat of nations) {
        players.push(pl(`${sp} ${nat} shared`, nat, 80, 20));
        players.push(pl(`${sp} ${nat} ${yr} solo`, nat, 75, 40)); // spoke-only
      }
      out.push(cs(sp, `20${10 + yr}`, players));
    }
  }
  return out;
}

describe("generateGrid targeted search (sparse data)", () => {
  const idx = buildIndex(sparseFixture());
  // Small thresholds so hubs+spokes+nations all qualify; large rowPoolSize so all
  // clubs are eligible rows (the search must find the solvable hub-anchored triple).
  const opts = { minClubSeasons: 3, minNationPlayers: 8, minCell: 2, tries: 400, rowPoolSize: 50 };

  it("finds a fully-solvable grid where blind random would fail", () => {
    const g = generateGrid(idx, "2026-06-15", opts);
    expect(g.rows).toHaveLength(3);
    expect(g.cols).toHaveLength(3);
    expect(gridSolvable(idx, g)).toBe(true);
  });

  it("solves across many dates", () => {
    for (const d of ["2026-01-01", "2026-03-03", "2026-07-07", "2026-11-11"]) {
      expect(gridSolvable(idx, generateGrid(idx, d, opts))).toBe(true);
    }
  });
});

describe("searchPlayers", () => {
  const idx = buildIndex(SEASONS);

  it("ignores queries shorter than 2 chars", () => {
    expect(searchPlayers(idx, "h")).toEqual([]);
  });

  it("matches diacritics-insensitively and returns a display name + hint", () => {
    const res: Suggestion[] = searchPlayers(idx, "fabregas");
    expect(res[0].display).toBe("Cesc Fàbregas");
    expect(res[0].key).toBe("cesc fabregas");
    expect(res[0].hint.length).toBeGreaterThan(0);
  });

  it("ranks prefix matches first", () => {
    const res = searchPlayers(idx, "henr");
    expect(res[0].display).toBe("Thierry Henry");
  });
});
