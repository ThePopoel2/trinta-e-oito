import { describe, it, expect } from "vitest";
import { parseFootballData, mapClubName } from "./defense.mjs";

const CSV = `Div,Date,HomeTeam,AwayTeam,FTHG,FTAG,FTR
E0,12/08/95,Arsenal,Chelsea,2,0,H
E0,19/08/95,Chelsea,Arsenal,1,1,D
E0,26/08/95,Arsenal,Liverpool,0,0,D
E0,02/09/95,Liverpool,Chelsea,3,1,H
`;

describe("parseFootballData", () => {
  it("computes clean sheets, goals conceded, matches, and table position per team", () => {
    const table = parseFootballData(CSV, "Premier League", "1995-96");
    const arsenal = table.find((t) => t.club === "Arsenal");
    expect(arsenal).toMatchObject({ matches: 3, goalsConceded: 1, cleanSheets: 2 });
    expect(arsenal.tablePosition).toBe(1);
    expect(arsenal.tableSize).toBe(3);
  });
});

describe("mapClubName", () => {
  it("maps football-data names to our club names", () => {
    expect(mapClubName("Man United")).toBe("Manchester United");
    expect(mapClubName("Tottenham")).toBe("Tottenham Hotspur");
    expect(mapClubName("Ein Frankfurt")).toBe("Eintracht Frankfurt");
  });
  it("passes through unmapped names unchanged", () => {
    expect(mapClubName("Arsenal")).toBe("Arsenal");
  });
});
