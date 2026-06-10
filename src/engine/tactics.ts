import { TeamStrength } from "./types";

export type Tactic = "attacking" | "balanced" | "defensive";

export const TACTIC_INFO: Record<Tactic, { label: string; att: number; def: number; blurb: string }> = {
  attacking: { label: "Attacking", att: 6, def: -5, blurb: "More goals, both ways" },
  balanced: { label: "Balanced", att: 0, def: 0, blurb: "No tilt" },
  defensive: { label: "Defensive", att: -5, def: 6, blurb: "Shut the door" },
};

const clamp = (v: number) => Math.max(0, Math.min(100, v));

/** Apply a mentality to a team's strength. With k=2.0 a ±6 swing is ~±25% goals. */
export function applyTactic(s: TeamStrength, t: Tactic): TeamStrength {
  const i = TACTIC_INFO[t];
  return { att: clamp(s.att + i.att), def: clamp(s.def + i.def) };
}
