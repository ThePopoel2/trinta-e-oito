import { WinTier } from "./types";

const TIER_BASE: Record<WinTier, number> = { PERFECT: 2000, INVINCIBLE: 800, CHAMPION: 400, NONE: 0 };

/** Underdog multiplier: a weaker XI earns more prestige for the same result. */
export function underdogMultiplier(avgStrength: number): number {
  const m = 1 + (75 - avgStrength) / 22; // strength 75 -> x1.0, 53 -> x2.0, 90 -> ~x0.3 (clamped)
  return Math.max(0.4, Math.min(3, m));
}

/** Prestige score for a finished season: tier + points, amplified by how weak the squad was. */
export function prestigeScore(tier: WinTier, points: number, avgStrength: number): number {
  return Math.round((TIER_BASE[tier] + points * 3) * underdogMultiplier(avgStrength));
}
