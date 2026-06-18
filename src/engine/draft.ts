import { fold } from "@/lib/fold";
import { ClubSeason, DraftState, Formation, FormationSlot, Position, SeedPlayer, linesOf } from "./types";

/** Build a formation from role-typed lines, left-to-right per line. */
function f(name: string, lines: [Position, string[]][]): Formation {
  const slots: FormationSlot[] = [];
  const counts: Record<string, number> = {};
  for (const [category, roles] of lines) {
    for (const role of roles) {
      counts[role] = (counts[role] ?? 0) + 1;
      slots.push({ id: `${role}${counts[role]}`, category, role });
    }
  }
  return { name, slots };
}

/** Selectable formations with real positions (left to right per line). */
export const FORMATIONS: Formation[] = [
  f("4-3-3", [["GK", ["GK"]], ["DEF", ["LB", "CB", "CB", "RB"]], ["MID", ["CDM", "CM", "CM"]], ["FWD", ["LW", "ST", "RW"]]]),
  f("4-4-2", [["GK", ["GK"]], ["DEF", ["LB", "CB", "CB", "RB"]], ["MID", ["LM", "CM", "CM", "RM"]], ["FWD", ["ST", "ST"]]]),
  f("3-5-2", [["GK", ["GK"]], ["DEF", ["CB", "CB", "CB"]], ["MID", ["LWB", "CM", "CDM", "CM", "RWB"]], ["FWD", ["ST", "ST"]]]),
  f("4-2-3-1", [["GK", ["GK"]], ["DEF", ["LB", "CB", "CB", "RB"]], ["MID", ["LW", "CDM", "CAM", "CDM", "RW"]], ["FWD", ["ST"]]]),
  f("5-3-2", [["GK", ["GK"]], ["DEF", ["LWB", "CB", "CB", "CB", "RWB"]], ["MID", ["CM", "CDM", "CM"]], ["FWD", ["ST", "ST"]]]),
  f("3-4-3", [["GK", ["GK"]], ["DEF", ["CB", "CB", "CB"]], ["MID", ["LM", "CM", "CM", "RM"]], ["FWD", ["LW", "ST", "RW"]]]),
  f("5-4-1", [["GK", ["GK"]], ["DEF", ["LB", "CB", "CB", "CB", "RB"]], ["MID", ["LM", "CM", "CM", "RM"]], ["FWD", ["ST"]]]),
];

/** Player role codes that count as a NATURAL fit for each slot role. */
const NATURAL: Record<string, string[]> = {
  GK: ["GK"],
  CB: ["CB"],
  LB: ["LB", "FB", "WB"],
  RB: ["RB", "FB", "WB"],
  LWB: ["WB", "LB", "FB", "LW"],
  RWB: ["WB", "RB", "FB", "RW"],
  CDM: ["CDM", "CM"],
  CM: ["CM", "CDM", "CAM"],
  CAM: ["CAM", "CM"],
  LM: ["LW", "W"],
  RM: ["RW", "W"],
  LW: ["LW", "W"],
  RW: ["RW", "W"],
  ST: ["ST"],
};

/** Parsed real-position codes from the player's record ("ST/RW" -> [ST, RW]). */
export function playerRoleCodes(p: SeedPlayer): string[] {
  return p.role ? p.role.split("/") : [];
}

/** True when the player's documented positions include this slot's role.
 * Players without granular data (or without a match) can still occupy any slot
 * in their line; natural fits are highlighted, not enforced (open data does not
 * record the side for every player). */
export function isNaturalFit(slotRole: string, p: SeedPlayer): boolean {
  const codes = playerRoleCodes(p);
  if (codes.length === 0) return false;
  const ok = NATURAL[slotRole] ?? [slotRole];
  return codes.some((c) => ok.includes(c));
}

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
  if (state.picks.some((p) => fold(p.player.name) === fold(player.name)))
    throw new Error(`Player ${player.name} already in the XI`);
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
