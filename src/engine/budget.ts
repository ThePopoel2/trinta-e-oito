import { DraftPick } from "./types";

/** Budget Draft: total squad OVR is capped, so every pick is a real trade-off. */
export const BUDGET_DEFAULT = 880; // avg 80 per slot across an XI
export const MIN_PLAYER_COST = 50; // cheapest realistic player in the pool

export function spentBudget(picks: DraftPick[]): number {
  return picks.reduce((s, p) => s + p.player.rating.ovr, 0);
}

export function remainingBudget(budget: number, picks: DraftPick[]): number {
  return budget - spentBudget(picks);
}

/**
 * A pick is affordable if, after paying its OVR, every remaining slot can still
 * be filled with a minimum-cost player (so the draft can never brick).
 */
export function canAfford(budget: number, picks: DraftPick[], totalSlots: number, ovr: number): boolean {
  const slotsLeftAfter = totalSlots - picks.length - 1;
  return ovr <= remainingBudget(budget, picks) - slotsLeftAfter * MIN_PLAYER_COST;
}
