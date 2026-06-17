import { describe, it, expect } from "vitest";
import { leagueStrengthAdj } from "./leagueStrength.mjs";

describe("leagueStrengthAdj", () => {
  it("reflects Serie A's 1990s peak and Ligue 1's discount", () => {
    expect(leagueStrengthAdj("Serie A", 1995)).toBe(1);
    expect(leagueStrengthAdj("Ligue 1", 2012)).toBe(-1);
  });
  it("reflects the Premier League / La Liga rise in the 2010s", () => {
    expect(leagueStrengthAdj("Premier League", 1992)).toBe(-1);
    expect(leagueStrengthAdj("Premier League", 2018)).toBe(1);
  });
  it("discounts the J1 League heavily and returns 0 for unknown leagues", () => {
    expect(leagueStrengthAdj("J1 League", 2010)).toBe(-4);
    expect(leagueStrengthAdj("Eredivisie", 2010)).toBe(0);
  });
});
