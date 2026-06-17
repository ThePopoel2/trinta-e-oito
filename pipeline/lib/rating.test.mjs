import { describe, it, expect } from "vitest";
import { availability, outputScore, keeperScore, teamQuality } from "./rating.mjs";
import { weightKey } from "./rating.mjs";

describe("availability", () => {
  it("is 1 for an ever-present starter and scales down", () => {
    expect(availability(38, 38)).toBeCloseTo(1, 2);
    expect(availability(19, 38)).toBeCloseTo(0.5, 2);
    expect(availability(0, 38)).toBe(0);
  });
  it("clamps above a full season and guards bad inputs", () => {
    expect(availability(45, 38)).toBe(1);
    expect(availability(10, 0)).toBe(0);
    expect(availability(null, 38)).toBe(0);
  });
});

describe("outputScore", () => {
  it("rewards a prolific forward and floors a barren one", () => {
    expect(outputScore("FWD", 28, 8, 34)).toBeGreaterThan(0.85);
    expect(outputScore("FWD", 2, 1, 30)).toBeLessThan(0.2);
  });
  it("uses a lower benchmark for midfielders", () => {
    expect(outputScore("MID", 12, 10, 34)).toBeGreaterThan(0.85);
  });
  it("treats defender output as a small bonus only", () => {
    expect(outputScore("DEF", 5, 2, 34)).toBeLessThan(0.35);
    expect(outputScore("DEF", 0, 0, 34)).toBe(0);
  });
  it("falls back to goals-only when assists are null", () => {
    expect(outputScore("FWD", 20, null, 34)).toBeGreaterThan(0.5);
  });
});

describe("keeperScore", () => {
  it("uses the player's own clean-sheet rate when present", () => {
    expect(keeperScore(20, 38, null)).toBeGreaterThan(0.85);
    expect(keeperScore(3, 38, null)).toBeLessThan(0.3);
  });
  it("falls back to the team rate when player clean sheets are null", () => {
    expect(keeperScore(null, 38, 0.5)).toBeGreaterThan(0.85);
  });
  it("is 0 with no signal at all", () => {
    expect(keeperScore(null, 38, null)).toBe(0);
  });
});

describe("teamQuality", () => {
  it("rewards a strong defensive record", () => {
    const strong = { cleanSheetRate: 0.5, goalsConcededPerGame: 0.7, tablePosition: 1, tableSize: 20 };
    expect(teamQuality("DEF", strong)).toBeGreaterThan(0.8);
  });
  it("punishes a leaky relegation side", () => {
    const weak = { cleanSheetRate: 0.05, goalsConcededPerGame: 2.2, tablePosition: 19, tableSize: 20 };
    expect(teamQuality("DEF", weak)).toBeLessThan(0.3);
  });
  it("returns a neutral 0.5 when no defensive data exists", () => {
    expect(teamQuality("DEF", null)).toBe(0.5);
  });
});

import { rateSeason } from "./rating.mjs";

const base = { league: "Premier League", leagueGames: 38, age: 27, sitelinks: 20, peak: null,
  season: null, stint: null, defense: null };

describe("rateSeason", () => {
  it("rates a prolific forward season highly and tags it 'season'", () => {
    const r = rateSeason({ ...base, position: "FWD",
      season: { apps: 34, goals: 28, assists: 8, cleanSheets: null },
      defense: { cleanSheetRate: 0.3, goalsConcededPerGame: 1.1, tablePosition: 2, tableSize: 20 } });
    expect(r.tier).toBe("season");
    expect(r.ovr).toBeGreaterThan(88);
  });
  it("rates a fringe season low even for a famous player", () => {
    const r = rateSeason({ ...base, position: "FWD", sitelinks: 180,
      season: { apps: 13, goals: 2, assists: 0, cleanSheets: null } });
    expect(r.ovr).toBeLessThan(78);
  });
  it("rates an elite keeper on clean sheets, not goals", () => {
    const r = rateSeason({ ...base, position: "GK",
      season: { apps: 38, goals: 0, assists: 0, cleanSheets: 21 },
      defense: { cleanSheetRate: 0.55, goalsConcededPerGame: 0.7, tablePosition: 1, tableSize: 20 } });
    expect(r.ovr).toBeGreaterThan(86);
  });
  it("rates a regular defender on a strong defence well despite no goals", () => {
    const r = rateSeason({ ...base, position: "DEF",
      season: { apps: 36, goals: 1, assists: 1, cleanSheets: null },
      defense: { cleanSheetRate: 0.5, goalsConcededPerGame: 0.7, tablePosition: 1, tableSize: 20 } });
    expect(r.ovr).toBeGreaterThan(82);
  });
  it("falls back to the stint tier when no per-season row exists", () => {
    const r = rateSeason({ ...base, position: "FWD", stint: { apps: 60, goals: 30, years: 2 } });
    expect(r.tier).toBe("stint");
  });
  it("falls back to fame when there is no stat at all", () => {
    const r = rateSeason({ ...base, position: "MID", sitelinks: 120 });
    expect(r.tier).toBe("fame");
    expect(r.ovr).toBeGreaterThan(80);
  });
  it("respects anchor rails", () => {
    const r = rateSeason({ ...base, position: "FWD", peak: 97,
      season: { apps: 5, goals: 0, assists: 0, cleanSheets: null } });
    expect(r.ovr).toBeGreaterThanOrEqual(75);
    expect(r.ovr).toBeLessThanOrEqual(97);
  });
});

describe("role-aware MID weighting + position-aware anchor floor", () => {
  const base2 = { league: "Premier League", leagueGames: 38, age: 27, sitelinks: 20, peak: null, season: null, stint: null, defense: null };

  it("classifies midfield roles", () => {
    expect(weightKey("MID", "CDM")).toBe("MID_DEF");
    expect(weightKey("MID", "CAM/RW")).toBe("MID_ATT");
    expect(weightKey("MID", "CM")).toBe("MID");
    expect(weightKey("DEF", "CB")).toBe("DEF");
  });

  it("rates a holding midfielder on availability + team, not goals", () => {
    const r = rateSeason({ ...base2, position: "MID", role: "CDM",
      season: { apps: 34, goals: 1, assists: 0, cleanSheets: null },
      defense: { cleanSheetRate: 0.5, goalsConcededPerGame: 0.8, tablePosition: 1, tableSize: 20 } });
    expect(r.ovr).toBeGreaterThan(80);
  });

  it("anchor-floors a stat-blind great (defensive mid) toward peak", () => {
    const r = rateSeason({ ...base2, position: "MID", role: "CDM", peak: 88,
      season: { apps: 30, goals: 1, assists: 0, cleanSheets: null } });
    expect(r.ovr).toBeGreaterThanOrEqual(80); // peak - 8
  });

  it("does NOT anchor-floor a forward's fringe season (output is valid)", () => {
    const r = rateSeason({ ...base2, position: "FWD", peak: 90,
      season: { apps: 12, goals: 1, assists: 0, cleanSheets: null } });
    expect(r.ovr).toBeLessThan(80);
  });
});

import { outputRate, buildCohorts, performance, rateCohort } from "./rating.mjs";

const v5base = { position: "FWD", role: "ST", league: "Premier League", season: "2010-11",
  leagueGames: 38, age: 27, sitelinks: 30, defense: null, peak: null, minutes: null, assists: 0, cleanSheets: null, teamCleanSheetRate: null };

describe("outputRate", () => {
  it("uses (goals+assists) per app when minutes absent", () => {
    expect(outputRate({ ...v5base, apps: 30, goals: 15, assists: 6 }, "FWD", "ST")).toBeCloseTo(0.7, 5);
  });
  it("uses per-90 when minutes present", () => {
    expect(outputRate({ ...v5base, apps: 30, minutes: 2700, goals: 15, assists: 0 }, "FWD", "ST")).toBeCloseTo(0.5, 5);
  });
  it("uses clean-sheet rate for keepers and null when no stat", () => {
    expect(outputRate({ ...v5base, position: "GK", apps: 38, cleanSheets: 19 }, "GK", "GK")).toBeCloseTo(0.5, 5);
    expect(outputRate({ ...v5base, apps: null, goals: null }, "FWD", "ST")).toBeNull();
  });
});

describe("buildCohorts + performance (cohort percentile + shrinkage)", () => {
  // a cohort of 10 forwards with rising output; the top one should percentile high
  const seasons = Array.from({ length: 10 }, (_, i) => ({ ...v5base, apps: 30, goals: i, assists: 0 }));
  const cohorts = buildCohorts(seasons);
  it("ranks a high performer near the top of its cohort", () => {
    const p = performance({ ...v5base, apps: 30, goals: 9, assists: 0 }, cohorts);
    expect(p).toBeGreaterThan(0.75);
  });
  it("shrinks a tiny-sample hot streak toward the middle", () => {
    const full = performance({ ...v5base, apps: 30, goals: 9, assists: 0 }, cohorts);
    const tiny = performance({ ...v5base, apps: 2, goals: 4, assists: 0 }, cohorts); // 2 G/app but 2 apps
    expect(tiny).toBeLessThan(full); // regressed toward the K=6 prior
    expect(tiny).toBeGreaterThan(0.55); // still above the 0.5 prior (its raw rate is high)
  });
  it("returns null when the player has no usable stat", () => {
    expect(performance({ ...v5base, apps: null, goals: null }, cohorts)).toBeNull();
  });
});

describe("rateCohort", () => {
  const seasons = Array.from({ length: 12 }, (_, i) => ({ ...v5base, apps: 34, goals: i, assists: 0 }));
  const cohorts = buildCohorts(seasons);
  it("rates a cohort-leading regular striker highly", () => {
    const { ovr, tier } = rateCohort({ ...v5base, apps: 34, goals: 11, assists: 0 }, cohorts);
    expect(tier).toBe("season");
    expect(ovr).toBeGreaterThan(80);
  });
  it("falls back to a fame prior (low ceiling) when there are no stats", () => {
    const { ovr, tier } = rateCohort({ ...v5base, apps: null, goals: null, sitelinks: 300 }, cohorts);
    expect(tier).toBe("fame");
    expect(ovr).toBeLessThanOrEqual(86); // fame can no longer mint a 90+
  });
  it("keeps a star regular near their anchored peak", () => {
    const { ovr } = rateCohort({ ...v5base, apps: 34, goals: 11, assists: 0, peak: 95 }, cohorts);
    expect(ovr).toBeGreaterThanOrEqual(92); // peak - 2
  });
  it("lifts an anchored star toward peak even with no usable season stats", () => {
    // missing data must not be read as a benched season (Shevchenko/Raúl bug)
    const { ovr, tier } = rateCohort({ ...v5base, apps: null, goals: null, sitelinks: 60, peak: 93 }, cohorts);
    expect(tier).toBe("fame");
    expect(ovr).toBeGreaterThanOrEqual(89); // peak - 4
  });
  it("lifts an anchored regular who missed time through injury (A>=0.4)", () => {
    // 16 of 38 games (0.42) is an injured regular, not a fringe player (Robben/Buffon bug)
    const { ovr } = rateCohort({ ...v5base, apps: 16, goals: 6, assists: 0, leagueGames: 38, peak: 92 }, cohorts);
    expect(ovr).toBeGreaterThanOrEqual(90); // peak - 2
  });
});
