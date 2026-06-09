import { Position } from "@/engine";

/** Rating tier → text color. Gold is reserved for the truly elite. */
export function ovrTextClass(ovr: number): string {
  if (ovr >= 90) return "text-gold";
  if (ovr >= 85) return "text-grass";
  if (ovr >= 80) return "text-chalk";
  return "text-chalk-dim";
}

export function ovrRingClass(ovr: number): string {
  if (ovr >= 90) return "ring-gold/50 bg-gold/10";
  if (ovr >= 85) return "ring-grass/50 bg-grass/10";
  if (ovr >= 80) return "ring-pitch-600 bg-pitch-700";
  return "ring-pitch-600 bg-pitch-800";
}

export const POSITION_LABEL: Record<Position, string> = {
  GK: "Goalkeeper",
  DEF: "Defence",
  MID: "Midfield",
  FWD: "Attack",
};
