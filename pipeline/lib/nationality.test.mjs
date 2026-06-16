import { describe, it, expect } from "vitest";
import { normalizeNation, chooseNation, buildNameMap, applyToClubs } from "./nationality.mjs";

describe("normalizeNation", () => {
  it("passes the four home nations through", () => {
    expect(normalizeNation("England")).toBe("England");
    expect(normalizeNation("Scotland")).toBe("Scotland");
    expect(normalizeNation("Wales")).toBe("Wales");
    expect(normalizeNation("Northern Ireland")).toBe("Northern Ireland");
  });
  it("normalises Republic of Ireland to Ireland", () => {
    expect(normalizeNation("Republic of Ireland")).toBe("Ireland");
    expect(normalizeNation("Ireland")).toBe("Ireland");
  });
  it("accepts any real country-for-sport (P1532 is authoritative)", () => {
    expect(normalizeNation("Nigeria")).toBe("Nigeria");
    expect(normalizeNation("Ivory Coast")).toBe("Ivory Coast");
    expect(normalizeNation("Germany")).toBe("Germany");
  });
  it("rejects the bad bucket itself and empty values", () => {
    expect(normalizeNation("United Kingdom")).toBeNull();
    expect(normalizeNation("")).toBeNull();
    expect(normalizeNation(undefined)).toBeNull();
  });
});

describe("chooseNation (resolution ladder)", () => {
  it("a genuine home/Ireland nation always wins over other sport values", () => {
    expect(chooseNation({ sport: ["England"], birthHome: null, override: null })).toBe("England");
    expect(chooseNation({ sport: ["France", "Scotland"], birthHome: null, override: null })).toBe("Scotland");
  });
  it("takes the real sport nation for a dual-national (no home value)", () => {
    expect(chooseNation({ sport: ["Nigeria"], birthHome: null, override: null })).toBe("Nigeria");
    expect(chooseNation({ sport: ["Germany"], birthHome: "England", override: null })).toBe("Germany"); // sport beats birthplace
  });
  it("falls back to birthplace home nation only when there is no sport value", () => {
    expect(chooseNation({ sport: [], birthHome: "Wales", override: null })).toBe("Wales");
  });
  it("falls back to a trusted curated override last", () => {
    expect(chooseNation({ sport: [], birthHome: null, override: "Northern Ireland" })).toBe("Northern Ireland");
    expect(chooseNation({ sport: [], birthHome: null, override: "Jamaica" })).toBe("Jamaica");
  });
  it("returns null when nothing resolves (leave as United Kingdom)", () => {
    expect(chooseNation({ sport: [], birthHome: null, override: null })).toBeNull();
    expect(chooseNation({ sport: ["United Kingdom"], birthHome: null, override: null })).toBeNull();
  });
});

describe("buildNameMap", () => {
  it("maps name -> nation and skips unresolved", () => {
    const m = buildNameMap([
      { name: "Gary Speed", nation: "Wales", sitelinks: 40 },
      { name: "Nobody", nation: null, sitelinks: 5 },
    ]);
    expect(m.get("Gary Speed")).toBe("Wales");
    expect(m.has("Nobody")).toBe(false);
  });
  it("resolves a same-name collision by highest sitelinks", () => {
    const m = buildNameMap([
      { name: "John Smith", nation: "England", sitelinks: 10 },
      { name: "John Smith", nation: "Scotland", sitelinks: 60 },
    ]);
    expect(m.get("John Smith")).toBe("Scotland");
  });
});

describe("applyToClubs", () => {
  const clubs = [
    { players: [
      { name: "Gary Speed", nationality: "United Kingdom" },
      { name: "Zinedine Zidane", nationality: "France" },
      { name: "Mystery Brit", nationality: "United Kingdom" },
    ] },
  ];
  const map = new Map([["Gary Speed", "Wales"]]);
  const res = applyToClubs(clubs, map);
  it("rewrites resolved UK players only", () => {
    expect(clubs[0].players[0].nationality).toBe("Wales");
    expect(clubs[0].players[1].nationality).toBe("France"); // untouched
    expect(clubs[0].players[2].nationality).toBe("United Kingdom"); // unresolved, left
  });
  it("reports counts and never drops rows", () => {
    expect(res.changed).toBe(1);
    expect(res.residual).toBe(1);
    expect(res.perNation).toEqual({ Wales: 1 });
    const total = clubs.reduce((n, c) => n + c.players.length, 0);
    expect(total).toBe(3);
  });
});
