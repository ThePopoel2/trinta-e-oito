/** End-to-end flows through the real zustand store: draft -> season/cup/gauntlet
 * -> persisted record. localStorage is stubbed so storage really executes. */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const mem = new Map<string, string>();
beforeAll(() => {
  (globalThis as Record<string, unknown>).window = globalThis;
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: (i: number) => [...mem.keys()][i] ?? null,
    get length() {
      return mem.size;
    },
  };
});

import { useDraftStore } from "./draftStore";
import { getRuns, getStats, getAlbum } from "./storage";
import { ClubSeason, SeedPlayer, Position, createSeasonRun, playRound, finishRun, DEFAULT_PARAMS } from "@/engine";

let uid = 0;
function player(position: Position, ovr = 80): SeedPlayer {
  uid++;
  return { id: `p${uid}`, name: `Player ${uid}`, position, nationality: "Brazil", rating: { ovr, att: ovr, def: ovr } };
}

function squadFor(categories: Position[]): ClubSeason {
  uid++;
  return {
    id: `squad-${uid}`,
    clubName: "Test FC",
    seasonLabel: "2010-11",
    era: 2010,
    finalPosition: 1,
    league: "Premier League",
    players: categories.map((c) => player(c)),
  };
}

/** Drive the real pick() through every slot of the current formation. */
function draftFullXI() {
  const store = useDraftStore;
  store.getState().confirmFormation(true);
  for (const slot of store.getState().draft.formation.slots) {
    const squad = squadFor([slot.category]);
    store.setState({ current: squad });
    store.getState().pick(squad.players[0], slot.id);
    expect(store.getState().draft.picks.some((p) => p.slotId === slot.id)).toBe(true);
  }
}

beforeEach(() => {
  mem.clear();
  useDraftStore.getState().reset();
});

describe("free season, end to end", () => {
  it("drafts 11, plays 38 rounds, records everything", () => {
    const store = useDraftStore;
    store.getState().startFree();
    draftFullXI();
    expect(store.getState().draft.picks).toHaveLength(11);

    store.getState().simulate();
    expect(store.getState().run).not.toBeNull();
    store.getState().playRemaining();

    const s = store.getState();
    expect(s.resultSaved).toBe(true);
    expect(s.lastRun).not.toBeNull();
    const rec = s.lastRun!;
    expect(rec.grid).toHaveLength(38);
    expect(rec.won + rec.drawn + rec.lost).toBe(38);
    expect(rec.points).toBe(rec.won * 3 + rec.drawn);
    expect(rec.xi).toHaveLength(11);
    expect(rec.prestige).toBeGreaterThanOrEqual(0);

    // persistence really happened
    expect(getRuns()).toHaveLength(1);
    expect(getStats().runs).toBe(1);
    expect(Object.keys(getAlbum())).toHaveLength(11);
  });

  it("incremental playNext agrees with the schedule and finishes exactly once", () => {
    const store = useDraftStore;
    store.getState().startFree();
    draftFullXI();
    store.getState().simulate();
    let rounds = 0;
    while (store.getState().playNext()) rounds++;
    expect(rounds).toBe(38);
    expect(store.getState().resultSaved).toBe(true);
    expect(getRuns()).toHaveLength(1); // no double-save
  });
});

describe("season engine determinism (the verifier contract)", () => {
  it("identical seed + tactics reproduce the identical season", () => {
    const bank = Array.from({ length: 19 }, (_, i) => ({
      id: `opp${i}`,
      name: `Opp ${i}`,
      strength: { att: 50 + i, def: 50 + (i % 7) },
      difficultyBand: "mid" as const,
    }));
    const play = () => {
      let run = createSeasonRun("you", "You", bank, "fixed-seed-42");
      while (run.matchdays.length < run.schedule.length) {
        run = playRound(run, { att: 70, def: 66 }, DEFAULT_PARAMS).run;
      }
      return finishRun(run);
    };
    const a = play();
    const b = play();
    expect(a.yourRow).toEqual(b.yourRow);
    expect(a.tier).toBe(b.tier);
    expect(a.standings).toEqual(b.standings);
  });
});

describe("continental cup, end to end", () => {
  it("plays a full campaign to a terminal state and records a run", () => {
    const store = useDraftStore;
    store.getState().startCup();
    draftFullXI();
    store.getState().simulate();
    expect(store.getState().cup).not.toBeNull();

    let guard = 0;
    while (!store.getState().cup!.over && guard++ < 60) {
      const m = store.getState().cupNext();
      expect(m).not.toBeNull();
      store.getState().cupResolve();
    }
    const cup = store.getState().cup!;
    expect(cup.over).toBe(true);
    expect(cup.won || cup.outAt !== null).toBe(true);
    const rec = store.getState().lastRun!;
    expect(rec.mode).toBe("cup");
    expect(rec.grid.length).toBe(rec.won + rec.drawn + rec.lost);
    expect(getRuns()).toHaveLength(1);
  });
});

describe("gauntlet, end to end", () => {
  it("survives until a draw/loss and banks the scalps", () => {
    const store = useDraftStore;
    store.getState().startGauntlet();
    draftFullXI();
    store.getState().simulate();
    expect(store.getState().gauntlet).not.toBeNull();

    let guard = 0;
    while (!store.getState().gauntlet!.over && guard++ < 300) {
      expect(store.getState().gauntletNext()).not.toBeNull();
      store.getState().gauntletResolve();
    }
    const g = store.getState().gauntlet!;
    expect(g.over).toBe(true);
    expect(["draw", "loss"]).toContain(g.endedBy);
    const rec = store.getState().lastRun!;
    expect(rec.mode).toBe("gauntlet");
    expect(rec.won).toBe(g.round);
    expect(rec.grid).toBe("W".repeat(g.round) + (g.endedBy === "draw" ? "D" : "L"));
  });
});

describe("replay buttons restart the same mode (the cup replay bug)", () => {
  it("startCup after a finished cup yields a fresh cup draft, not free play", () => {
    const store = useDraftStore;
    store.getState().startCup();
    draftFullXI();
    store.getState().simulate();
    let guard = 0;
    while (!store.getState().cup!.over && guard++ < 60) {
      store.getState().cupNext();
      store.getState().cupResolve();
    }
    store.getState().startCup(); // what the New campaign button now calls
    const s = store.getState();
    expect(s.mode).toBe("cup");
    expect(s.cup).toBeNull(); // back to drafting
    expect(s.draft.picks).toHaveLength(0);
    expect(s.formationConfirmed).toBe(false);
  });
});

describe("weekly rules are enforced by the store", () => {
  it("rejects picks above the OVR cap", () => {
    const store = useDraftStore;
    store.getState().startWeekly("2026-W24", { id: "test-cap", label: "Cap", desc: "", maxOvr: 85 });
    store.getState().confirmFormation(true);
    const gkSlot = store.getState().draft.formation.slots[0];
    const squad = squadFor(["GK"]);
    squad.players[0].rating.ovr = 92;
    store.setState({ current: squad });
    store.getState().pick(squad.players[0], gkSlot.id);
    expect(store.getState().draft.picks).toHaveLength(0); // refused
  });
});

describe("dedupe guard: same player cannot appear twice in an XI", () => {
  it("rejects the same player into two slots (dedupe by name)", () => {
    const store = useDraftStore;
    store.getState().startFree();
    store.setState({ dataLoaded: true });
    // find a club with >=11 players and a DEF (4-3-3 has 4 DEF slots, so slots[1] is guaranteed)
    const cs = store.getState().clubSeasons.find(
      (c) => c.players.length >= 11 && c.players.some((p) => p.position === "DEF")
    )!;
    const p = cs.players.find((pl) => pl.position === "DEF")!;
    store.setState({ current: cs });
    const slots = store.getState().draft.formation.slots.filter((s) => s.category === p.position);
    // pick into first slot
    store.getState().pick(p, slots[0].id);
    // restore current and attempt the same player in a second slot
    store.setState({ current: cs });
    store.getState().pick(p, slots[1].id); // same player again — should be rejected
    const names = store.getState().draft.picks.map((x) => x.player.name);
    expect(names.filter((n) => n === p.name)).toHaveLength(1);
  });
});

describe("persistence: active roll is kept across reload", () => {
  it("a rolled daily (0 picks) is persistable with its current board + counters", () => {
    const store = useDraftStore;
    store.getState().startDaily("2026-01-01");
    store.setState({ dataLoaded: true, formationConfirmed: true });
    const cs = store.getState().clubSeasons.find((c) => c.players.length >= 11)!;
    store.setState({ current: cs });
    const s = store.getState();
    // the conditions the persistence block uses must keep this session (not delete it)
    const shouldKeep = !(s.run || s.cup || s.gauntlet || s.mode === "duel" || s.resultSaved)
      && !(s.draft.picks.length === 0 && !s.formationConfirmed && !s.current);
    expect(shouldKeep).toBe(true);
    expect(s.current).not.toBeNull();
  });
});

describe("rolls never soft-lock the draft", () => {
  it("skips club-seasons with nobody signable for the open slots", () => {
    const store = useDraftStore;
    store.getState().startFree();
    // only goalkeepers in the useless squads; one usable squad with a DEF
    const useless = Array.from({ length: 5 }, () => squadFor(["GK"]));
    const usable = squadFor(["DEF"]);
    store.setState({ dataLoaded: true, clubSeasons: [...useless, usable], formationConfirmed: true });
    // fill the GK slot so GK-only squads have no fit
    const gkSlot = store.getState().draft.formation.slots.find((s) => s.category === "GK")!;
    const gk = squadFor(["GK"]);
    store.setState({ current: gk });
    store.getState().pick(gk.players[0], gkSlot.id);
    for (let i = 0; i < 10; i++) {
      store.getState().roll();
      expect(store.getState().current?.id).toBe(usable.id);
      store.setState({ current: null });
    }
  });
});

describe("duel handoff", () => {
  it("records player 1, then resets the board for player 2 on the same seed", () => {
    const store = useDraftStore;
    store.getState().startDuel();
    const seed = store.getState().duel!.seed;
    draftFullXI();
    store.getState().simulate();
    store.getState().playRemaining();
    expect(store.getState().duel!.p1).not.toBeNull();

    store.getState().nextDuelTurn();
    const s = store.getState();
    expect(s.duel!.turn).toBe(2);
    expect(s.duel!.seed).toBe(seed); // same dice for both
    expect(s.draft.picks).toHaveLength(0);
    expect(s.run).toBeNull();
  });
});
