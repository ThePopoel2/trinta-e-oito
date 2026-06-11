import { describe, it, expect } from "vitest";
import {
  FORMATION_433,
  FORMATIONS,
  newDraft,
  rollClubSeason,
  openSlots,
  eligiblePlayers,
  assignPlayer,
  isComplete,
  isNaturalFit,
  playerRoleCodes,
} from "./draft";
import { ClubSeason, SeedPlayer } from "./types";
import { createRng } from "./rng";

function p(id: string, position: SeedPlayer["position"]): SeedPlayer {
  return { id, name: id, position, nationality: "AZ", rating: { ovr: 80, att: 60, def: 60 } };
}

const cs: ClubSeason = {
  id: "cs1",
  clubName: "Test FC",
  seasonLabel: "1994",
  era: 1990,
  finalPosition: 1,
  players: [p("gk1", "GK"), p("df1", "DEF"), p("mf1", "MID"), p("fw1", "FWD")],
};

describe("FORMATION_433", () => {
  it("has 11 slots: 1 GK, 4 DEF, 3 MID, 3 FWD", () => {
    expect(FORMATION_433.slots).toHaveLength(11);
    const count = (c: string) => FORMATION_433.slots.filter((s) => s.category === c).length;
    expect(count("GK")).toBe(1);
    expect(count("DEF")).toBe(4);
    expect(count("MID")).toBe(3);
    expect(count("FWD")).toBe(3);
  });
});

describe("role-typed slots", () => {
  it("4-3-3 carries real positions left-to-right", () => {
    expect(FORMATION_433.slots.map((s) => s.role)).toEqual([
      "GK", "LB", "CB", "CB", "RB", "CDM", "CM", "CM", "LW", "ST", "RW",
    ]);
  });

  it("every formation has 11 role-typed slots", () => {
    for (const f of FORMATIONS) {
      expect(f.slots).toHaveLength(11);
      for (const s of f.slots) expect(s.role.length).toBeGreaterThan(0);
    }
  });

  it("natural fit follows documented roles, never blocks the line", () => {
    const winger: SeedPlayer = { id: "w", name: "W", position: "FWD", role: "RW", nationality: "X", rating: { ovr: 85, att: 85, def: 30 } };
    expect(isNaturalFit("RW", winger)).toBe(true);
    expect(isNaturalFit("RM", winger)).toBe(true); // wide right in a 4-4-2
    expect(isNaturalFit("ST", winger)).toBe(false);
    expect(isNaturalFit("LW", winger)).toBe(false);

    const genericFwd: SeedPlayer = { ...winger, id: "g", role: undefined };
    expect(playerRoleCodes(genericFwd)).toEqual([]);
    expect(isNaturalFit("ST", genericFwd)).toBe(false); // no data: nothing highlighted, everything playable

    const fullback: SeedPlayer = { ...winger, id: "fb", position: "DEF", role: "LB" };
    expect(isNaturalFit("LB", fullback)).toBe(true);
    expect(isNaturalFit("LWB", fullback)).toBe(true);
    expect(isNaturalFit("CB", fullback)).toBe(false);
  });
});

describe("rollClubSeason", () => {
  it("is deterministic for the same rng seed", () => {
    const list: ClubSeason[] = [cs, { ...cs, id: "cs2" }, { ...cs, id: "cs3" }];
    expect(rollClubSeason(list, createRng("z")).id).toBe(rollClubSeason(list, createRng("z")).id);
  });
});

describe("eligiblePlayers + assignPlayer", () => {
  it("only offers players that fit an open slot category", () => {
    const state = newDraft(FORMATION_433);
    const elig = eligiblePlayers(cs, state);
    expect(elig.map((e) => e.id).sort()).toEqual(["df1", "fw1", "gk1", "mf1"]);
  });

  it("assigning a GK fills the GK slot and removes it from open slots", () => {
    let state = newDraft(FORMATION_433);
    const gkSlot = openSlots(state).find((s) => s.category === "GK")!;
    state = assignPlayer(state, cs, p("gk1", "GK"), gkSlot.id);
    expect(state.picks).toHaveLength(1);
    expect(openSlots(state).some((s) => s.id === gkSlot.id)).toBe(false);
    expect(state.picks[0].clubName).toBe("Test FC");
    expect(state.picks[0].era).toBe(1990);
  });

  it("multi-position players fill any of their real lines, and only those", () => {
    const poly: SeedPlayer = {
      id: "poly",
      name: "Poly",
      position: "FWD",
      positions: ["FWD", "MID"],
      role: "ST/RW",
      nationality: "AZ",
      rating: { ovr: 88, att: 85, def: 40 },
    };
    const squad: ClubSeason = { ...cs, id: "cs-poly", players: [poly] };
    let state = newDraft(FORMATION_433);

    // eligible while MID is open even if we pretend FWD is gone
    const fwdSlots = FORMATION_433.slots.filter((s) => s.category === "FWD");
    for (const s of fwdSlots) state = assignPlayer(state, cs, p(`f-${s.id}`, "FWD"), s.id);
    expect(eligiblePlayers(squad, state).map((e) => e.id)).toContain("poly");

    // can be placed in a MID slot...
    const midSlot = openSlots(state).find((s) => s.category === "MID")!;
    const placed = assignPlayer(state, squad, poly, midSlot.id);
    expect(placed.picks.some((x) => x.player.id === "poly" && x.slotId === midSlot.id)).toBe(true);

    // ...but never in DEF
    const defSlot = openSlots(state).find((s) => s.category === "DEF")!;
    expect(() => assignPlayer(state, squad, poly, defSlot.id)).toThrow();
  });

  it("isComplete is true only when all 11 slots are filled", () => {
    let state = newDraft(FORMATION_433);
    expect(isComplete(state)).toBe(false);
    for (const slot of [...FORMATION_433.slots]) {
      state = assignPlayer(state, cs, p(`x-${slot.id}`, slot.category), slot.id);
    }
    expect(isComplete(state)).toBe(true);
  });
});
