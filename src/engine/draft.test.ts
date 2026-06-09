import { describe, it, expect } from "vitest";
import {
  FORMATION_433,
  newDraft,
  rollClubSeason,
  openSlots,
  eligiblePlayers,
  assignPlayer,
  isComplete,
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

  it("isComplete is true only when all 11 slots are filled", () => {
    let state = newDraft(FORMATION_433);
    expect(isComplete(state)).toBe(false);
    for (const slot of [...FORMATION_433.slots]) {
      state = assignPlayer(state, cs, p(`x-${slot.id}`, slot.category), slot.id);
    }
    expect(isComplete(state)).toBe(true);
  });
});
