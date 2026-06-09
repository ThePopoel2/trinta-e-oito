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
} from "@/engine";
import { CURATED_ONLY, loadClubData } from "@/data/clubs";

interface DraftStore {
  clubSeasons: ClubSeason[];
  opponentBank: OpponentTeam[];
  dataLoaded: boolean;
  teamCount: number;
  formationName: string;
  draft: DraftState;
  current: ClubSeason | null;
  rollNonce: number;
  season: SeasonByMatchday | null;
  revealed: number;
  autoplay: boolean;
  initData: () => Promise<void>;
  setFormation: (name: string) => void;
  roll: () => void;
  pick: (player: SeedPlayer, slotId: string) => void;
  reroll: () => void;
  simulate: () => void;
  advance: () => void;
  playAll: () => void;
  toggleAutoplay: () => void;
  reset: () => void;
}

const DEFAULT_FORMATION = FORMATIONS[0].name;

export const useDraftStore = create<DraftStore>((set, get) => ({
  clubSeasons: CURATED_ONLY.clubSeasons,
  opponentBank: CURATED_ONLY.opponentBank,
  dataLoaded: false,
  teamCount: CURATED_ONLY.clubSeasons.length,
  formationName: DEFAULT_FORMATION,
  draft: newDraft(formationByName(DEFAULT_FORMATION)),
  current: null,
  rollNonce: 0,
  season: null,
  revealed: 0,
  autoplay: false,

  initData: async () => {
    if (get().dataLoaded) return;
    const data = await loadClubData();
    set({
      clubSeasons: data.clubSeasons,
      opponentBank: data.opponentBank,
      dataLoaded: true,
      teamCount: data.clubSeasons.length,
    });
  },

  setFormation: (name) => {
    if (get().draft.picks.length > 0) return;
    set({ formationName: name, draft: newDraft(formationByName(name)), current: null });
  },

  roll: () => {
    const nonce = get().rollNonce + 1;
    const cs = rollClubSeason(get().clubSeasons, createRng(`roll:${nonce}:${Date.now()}`));
    set((s) => ({ current: cs, rollNonce: nonce, draft: { ...s.draft, rollsUsed: s.draft.rollsUsed + 1 } }));
  },

  pick: (player, slotId) => {
    const { draft, current } = get();
    if (!current) return;
    set({ draft: assignPlayer(draft, current, player, slotId), current: null });
  },

  reroll: () => {
    const { draft, rollNonce } = get();
    if (draft.rerollsRemaining <= 0) return;
    const nonce = rollNonce + 1;
    const cs = rollClubSeason(get().clubSeasons, createRng(`reroll:${nonce}:${Date.now()}`));
    set({ current: cs, rollNonce: nonce, draft: { ...draft, rerollsRemaining: draft.rerollsRemaining - 1 } });
  },

  simulate: () => {
    const { draft, opponentBank } = get();
    if (!isComplete(draft)) return;
    const strength = teamStrengthFromDraft(draft.picks);
    const seed = `run:${Date.now()}:${Math.random()}`;
    const season = simulateSeasonByMatchday(strength, "you", "Your XI", opponentBank, seed, DEFAULT_PARAMS);
    set({ season, revealed: 0, autoplay: false });
  },

  advance: () => {
    const { revealed, season } = get();
    if (!season) return;
    const next = Math.min(season.matchdays.length, revealed + 1);
    set({ revealed: next, autoplay: next >= season.matchdays.length ? false : get().autoplay });
  },

  playAll: () => {
    const { season } = get();
    if (!season) return;
    set({ revealed: season.matchdays.length, autoplay: false });
  },

  toggleAutoplay: () => set((s) => ({ autoplay: !s.autoplay })),

  reset: () => {
    const name = get().formationName;
    set({ draft: newDraft(formationByName(name)), current: null, rollNonce: 0, season: null, revealed: 0, autoplay: false });
  },
}));
