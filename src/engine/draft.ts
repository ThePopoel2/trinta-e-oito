import { ClubSeason, DraftState, Formation, FormationSlot, SeedPlayer } from "./types";

export const FORMATION_433: Formation = {
  name: "4-3-3",
  slots: [
    { id: "GK1", category: "GK" },
    { id: "DEF1", category: "DEF" },
    { id: "DEF2", category: "DEF" },
    { id: "DEF3", category: "DEF" },
    { id: "DEF4", category: "DEF" },
    { id: "MID1", category: "MID" },
    { id: "MID2", category: "MID" },
    { id: "MID3", category: "MID" },
    { id: "FWD1", category: "FWD" },
    { id: "FWD2", category: "FWD" },
    { id: "FWD3", category: "FWD" },
  ],
};

export function newDraft(formation: Formation, rerolls = 3): DraftState {
  return { formation, picks: [], rollsUsed: 0, rerollsRemaining: rerolls };
}

export function rollClubSeason(list: ClubSeason[], rng: () => number): ClubSeason {
  return list[Math.floor(rng() * list.length)];
}

export function openSlots(state: DraftState): FormationSlot[] {
  const filled = new Set(state.picks.map((p) => p.slotId));
  return state.formation.slots.filter((s) => !filled.has(s.id));
}

export function eligiblePlayers(clubSeason: ClubSeason, state: DraftState): SeedPlayer[] {
  const openCategories = new Set(openSlots(state).map((s) => s.category));
  const pickedPlayerIds = new Set(state.picks.map((p) => p.player.id));
  return clubSeason.players.filter(
    (pl) => openCategories.has(pl.position) && !pickedPlayerIds.has(pl.id)
  );
}

export function assignPlayer(
  state: DraftState,
  clubSeason: ClubSeason,
  player: SeedPlayer,
  slotId: string
): DraftState {
  const slot = state.formation.slots.find((s) => s.id === slotId);
  if (!slot) throw new Error(`Unknown slot ${slotId}`);
  if (slot.category !== player.position)
    throw new Error(`Player ${player.id} (${player.position}) cannot fill ${slot.category} slot`);
  if (state.picks.some((p) => p.slotId === slotId))
    throw new Error(`Slot ${slotId} already filled`);
  return {
    ...state,
    picks: [
      ...state.picks,
      {
        slotId,
        player,
        fromClubSeasonId: clubSeason.id,
        clubName: clubSeason.clubName,
        era: clubSeason.era,
      },
    ],
  };
}

export function isComplete(state: DraftState): boolean {
  return state.picks.length === state.formation.slots.length;
}
