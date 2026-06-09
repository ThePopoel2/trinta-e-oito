"use client";
import { create } from "zustand";
import {
  ClubSeason,
  DraftState,
  SeasonResult,
  SeedPlayer,
  DEFAULT_PARAMS,
  FORMATION_433,
  newDraft,
  rollClubSeason,
  assignPlayer,
  isComplete,
  teamStrengthFromDraft,
  simulateSeason,
  createRng,
} from "@/engine";
import { REAL_CLUB_SEASONS as CLUB_SEASONS, REAL_OPPONENT_BANK as OPPONENT_BANK } from "@/data/realClubs";

interface DraftStore {
  draft: DraftState;
  current: ClubSeason | null;
  rollNonce: number;
  result: SeasonResult | null;
  roll: () => void;
  pick: (player: SeedPlayer, slotId: string) => void;
  reroll: () => void;
  simulate: () => void;
  reset: () => void;
}

function rngFor(nonce: number) {
  return createRng(`draft:${nonce}`);
}

export const useDraftStore = create<DraftStore>((set, get) => ({
  draft: newDraft(FORMATION_433),
  current: null,
  rollNonce: 0,
  result: null,
  roll: () => {
    const nonce = get().rollNonce + 1;
    const cs = rollClubSeason(CLUB_SEASONS, rngFor(nonce));
    set((s) => ({
      current: cs,
      rollNonce: nonce,
      draft: { ...s.draft, rollsUsed: s.draft.rollsUsed + 1 },
    }));
  },
  pick: (player, slotId) => {
    const { draft, current } = get();
    if (!current) return;
    const next = assignPlayer(draft, current, player, slotId);
    set({ draft: next, current: null });
  },
  reroll: () => {
    const { draft } = get();
    if (draft.rerollsRemaining <= 0) return;
    const nonce = get().rollNonce + 1;
    const cs = rollClubSeason(CLUB_SEASONS, rngFor(nonce));
    set({
      current: cs,
      rollNonce: nonce,
      draft: { ...draft, rerollsRemaining: draft.rerollsRemaining - 1 },
    });
  },
  simulate: () => {
    const { draft } = get();
    if (!isComplete(draft)) return;
    const strength = teamStrengthFromDraft(draft.picks);
    const seed = `run:${Date.now()}`;
    set({
      result: simulateSeason(strength, "you", "Your XI", OPPONENT_BANK, seed, DEFAULT_PARAMS),
    });
  },
  reset: () => set({ draft: newDraft(FORMATION_433), current: null, rollNonce: 0, result: null }),
}));
