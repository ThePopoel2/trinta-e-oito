import { describe, it, expect } from "vitest";
import { parseCareerStats, statsForTitle, _setFetcher } from "./wikistats.mjs";

const TABLE = `
{| class="wikitable"
|-
! Club !! Season !! Division !! Apps !! Goals
|-
| rowspan="2"| [[West Ham United F.C.|West Ham United]]
| 1995–96 || [[Premier League]] || 30 || 5
|-
| 1996–97 || Premier League || 28 || 3
|-
| [[Arsenal F.C.|Arsenal]]
| 1997–98 || Premier League || 35 || 9
|}
`;

describe("parseCareerStats", () => {
  it("extracts per-season club/apps/goals rows", () => {
    const rows = parseCareerStats(TABLE);
    expect(rows).toContainEqual(
      expect.objectContaining({ club: "West Ham United", season: "1995-96", apps: 30, goals: 5 })
    );
    expect(rows.find((r) => r.season === "1997-98")?.club).toBe("Arsenal");
  });
  it("normalises en-dash seasons to YYYY-YY", () => {
    const rows = parseCareerStats(TABLE);
    expect(rows.every((r) => /^\d{4}-\d{2,4}$/.test(r.season))).toBe(true);
  });
  it("returns [] for an article with no stats table", () => {
    expect(parseCareerStats("Just prose, no table.")).toEqual([]);
  });
});

describe("statsForTitle", () => {
  it("fetches wikitext via the injected fetcher and parses it", async () => {
    _setFetcher(async (title) => {
      expect(title).toBe("Frank Lampard");
      return `{| class="wikitable"
|-
! Club !! Season !! Division !! Apps !! Goals
|-
| [[West Ham United F.C.|West Ham United]] || 1996–97 || Premier League || 13 || 0
|}`;
    });
    const rows = await statsForTitle("Frank Lampard");
    expect(rows[0]).toMatchObject({ club: "West Ham United", season: "1996-97", apps: 13 });
  });
});
