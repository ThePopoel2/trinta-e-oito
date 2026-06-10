"use client";
import { create } from "zustand";
import {
  ClubSeason,
  DraftState,
  OpponentTeam,
  SeasonByMatchday,
  SeedPlayer,
  DEFAULT_PARAMS,
  FORMATIONS,
  formationByName,
  newDraft,
  rollClubSeason,
  assignPlayer,
  isComplete,
  teamStrengthFromDraft,
  simulateSeasonByMatchday,
  createRng,
  dailySeed,
  todayKey,
  prestigeScore,
} from "@/engine";
import { CURATED_ONLY, loadClubData } from "@/data/clubs";
import { saveRun, RunRecord, XiSlot } from "./storage";

type Mode = "free" | "daily";

interface DraftStore {
  clubSeasons: ClubSeason[];
  opponentBank: OpponentTeam[];
  dataLoaded: boolean;
  teamCount: number;
  mode: Mode;
  dailyDate: string | null;
  formationName: string;
  draft: DraftState;
  current: ClubSeason | null;
  rollNonce: number;
  season: SeasonByMatchday | null;
  seed: string;
  revealed: number;
  autoplay: boolean;
  resultSaved: boolean;
  initData: () => Promise<void>;
  startFree: () => void;
  startDaily: (dateKey?: string) => void;
  setFormation: (name: string) => void;
  roll: () => void;
  pick: (player: SeedPlayer, slotId: string) => void;
  reroll: () => void;
  simulate: () => void;
  advance: () => void;
  playAll: () => void;
  toggleAutoplay: () => void;
  recordResult: () => void;
  reset: () => void;
}

const DEFAULT_FORMATION = FORMATIONS[0].name;
const freshDraft = (name: string) => newDraft(formationByName(name));

function seedRoll(mode: Mode, dailyDate: string | null, kind: string, nonce: number): string {
  return mode === "daily" && dailyDate
    ? `${dailySeed(dailyDate)}:${kind}:${nonce}`
    : `${kind}:${nonce}:${Date.now()}`;
}

export const useDraftStore = create<DraftStore>((set, get) => ({
  clubSeasons: CURATED_ONLY.clubSeasons,
  opponentBank: CURATED_ONLY.opponentBank,
  dataLoaded: false,
  teamCount: CURATED_ONLY.clubSeasons.length,
  mode: "free",
  dailyDate: null,
  formationName: DEFAULT_FORMATION,
  draft: freshDraft(DEFAULT_FORMATION),
  current: null,
  rollNonce: 0,
  season: null,
  seed: "",
  revealed: 0,
  autoplay: false,
  resultSaved: false,

  initData: async () => {
    if (get().dataLoaded) return;
    const data = await loadClubData();
    set({ clubSeasons: data.clubSeasons, opponentBank: data.opponentBank, dataLoaded: true, teamCount: data.clubSeasons.length });
  },

  startFree: () => {
    const name = get().formationName;
    set({ mode: "free", dailyDate: null, draft: freshDraft(name), current: null, rollNonce: 0, season: null, revealed: 0, autoplay: false, resultSaved: false });
  },

  startDaily: (dateKey) => {
    const name = get().formationName;
    set({ mode: "daily", dailyDate: dateKey ?? todayKey(), draft: freshDraft(name), current: null, rollNonce: 0, season: null, revealed: 0, autoplay: false, resultSaved: false });
  },

  setFormation: (name) => {
    if (get().draft.picks.length > 0) return;
    set({ formationName: name, draft: freshDraft(name), current: null });
  },

  roll: () => {
    const { rollNonce, mode, dailyDate, clubSeasons } = get();
    const nonce = rollNonce + 1;
    const cs = rollClubSeason(clubSeasons, createRng(seedRoll(mode, dailyDate, "roll", nonce)));
    set((s) => ({ current: cs, rollNonce: nonce, draft: { ...s.draft, rollsUsed: s.draft.rollsUsed + 1 } }));
  },

  pick: (player, slotId) => {
    const { draft, current } = get();
    if (!current) return;
    set({ draft: assignPlayer(draft, current, player, slotId), current: null });
  },

  reroll: () => {
    const { draft, rollNonce, mode, dailyDate, clubSeasons } = get();
    if (draft.rerollsRemaining <= 0) return;
    const nonce = rollNonce + 1;
    const cs = rollClubSeason(clubSeasons, createRng(seedRoll(mode, dailyDate, "reroll", nonce)));
    set({ current: cs, rollNonce: nonce, draft: { ...draft, rerollsRemaining: draft.rerollsRemaining - 1 } });
  },

  simulate: () => {
    const { draft, opponentBank, mode, dailyDate } = get();
    if (!isComplete(draft)) return;
    const strength = teamStrengthFromDraft(draft.picks);
    const seed = mode === "daily" && dailyDate ? dailySeed(dailyDate) : `run:${Date.now()}:${Math.random()}`;
    const season = simulateSeasonByMatchday(strength, "you", "Your XI", opponentBank, seed, DEFAULT_PARAMS);
    set({ season, seed, revealed: 0, autoplay: false, resultSaved: false });
  },

  advance: () => {
    const { revealed, season } = get();
    if (!season) return;
    const total = season.matchdays.length;
    const next = Math.min(total, revealed + 1);
    set({ revealed: next, autoplay: next >= total ? false : get().autoplay });
    if (next >= total) get().recordResult();
  },

  playAll: () => {
    const { season } = get();
    if (!season) return;
    set({ revealed: season.matchdays.length, autoplay: false });
    get().recordResult();
  },

  toggleAutoplay: () => set((s) => ({ autoplay: !s.autoplay })),

  recordResult: () => {
    const { season, draft, mode, dailyDate, formationName, clubSeasons, resultSaved, seed } = get();
    if (!season || resultSaved) return;
    const strength = teamStrengthFromDraft(draft.picks);
    const squadStrength = Math.round((strength.att + strength.def) / 2);
    const youId = season.yourTeamId;
    const grid = season.matchdays
      .map((md) => {
        const m = md.yourMatch;
        const youHome = m.homeId === youId;
        const won = (youHome && m.outcome === "home") || (!youHome && m.outcome === "away");
        return won ? "W" : m.outcome === "draw" ? "D" : "L";
      })
      .join("");
    const xi: XiSlot[] = draft.picks.map((p) => {
      const cs = clubSeasons.find((c) => c.id === p.fromClubSeasonId);
      return { name: p.player.name, pos: p.player.position, ovr: p.player.rating.ovr, club: p.clubName, season: cs?.seasonLabel ?? `${p.era}s` };
    });
    const r = season.yourRow;
    const run: RunRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dateKey: dailyDate ?? todayKey(),
      mode,
      formation: formationName,
      tier: season.tier,
      won: r.won,
      drawn: r.drawn,
      lost: r.lost,
      points: r.points,
      xi,
      grid,
      prestige: prestigeScore(season.tier, r.points, squadStrength),
      squadStrength,
      seed,
      ts: Date.now(),
    };
    saveRun(run);
    set({ resultSaved: true });
  },

  reset: () => {
    const name = get().formationName;
    set({ mode: "free", dailyDate: null, draft: freshDraft(name), current: null, rollNonce: 0, season: null, revealed: 0, autoplay: false, resultSaved: false });
  },
}));
