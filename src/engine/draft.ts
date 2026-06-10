import { ClubSeason, DraftState, Formation, FormationSlot, Position, SeedPlayer, linesOf } from "./types";

function buildFormation(name: string, counts: Record<Position, number>): Formation {
  const order: Position[] = ["GK", "DEF", "MID", "FWD"];
  const slots: FormationSlot[] = [];
  for (const cat of order) {
    for (let i = 1; i <= counts[cat]; i++) slots.push({ id: `${cat}${i}`, category: cat });
  }
  return { name, slots };
}

/** Selectable formations (all 11 outfield+GK). */
export const FORMATIONS: Formation[] = [
  buildFormation("4-3-3", { GK: 1, DEF: 4, MID: 3, FWD: 3 }),
  buildFormation("4-4-2", { GK: 1, DEF: 4, MID: 4, FWD: 2 }),
  buildFormation("3-5-2", { GK: 1, DEF: 3, MID: 5, FWD: 2 }),
  buildFormation("4-2-3-1", { GK: 1, DEF: 4, MID: 5, FWD: 1 }),
  buildFormation("5-3-2", { GK: 1, DEF: 5, MID: 3, FWD: 2 }),
  buildFormation("3-4-3", { GK: 1, DEF: 3, MID: 4, FWD: 3 }),
  buildFormation("5-4-1", { GK: 1, DEF: 5, MID: 4, FWD: 1 }),
];

export const FORMATION_433: Formation = FORMATIONS[0];

export function formationByName(name: string): Formation {
  return FORMATIONS.find((f) => f.name === name) ?? FORMATION_433;
}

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
    (pl) => !pickedPlayerIds.has(pl.id) && linesOf(pl).some((pos) => openCategories.has(pos))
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
  if (!linesOf(player).includes(slot.category))
    throw new Error(`Player ${player.id} (${linesOf(player).join("/")}) cannot fill ${slot.category} slot`);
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
