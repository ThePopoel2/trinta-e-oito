/** The Weekly: one shared seed + a rotating constraint, Monday to Sunday. */
export interface WeeklyRule {
  id: string;
  label: string;
  desc: string;
  budget?: number;
  era?: number;
  league?: string;
  maxOvr?: number;
}

export const WEEKLY_RULES: WeeklyRule[] = [
  { id: "tight", label: "Tight Budget", desc: "Squad cap 700. Bargain hunting only.", budget: 700 },
  { id: "nineties", label: "The Nineties", desc: "Only club-seasons from the 1990s.", era: 1990 },
  { id: "nostars", label: "No Stars", desc: "Nobody rated above 82 allowed.", maxOvr: 82 },
  { id: "english", label: "English Week", desc: "Premier League squads only.", league: "Premier League" },
  { id: "calcio", label: "Calcio Week", desc: "Serie A squads only.", league: "Serie A" },
  { id: "budget800", label: "Budget 800", desc: "Squad cap 800. Stars cost depth.", budget: 800 },
];

/** Monday of the current week, as YYYY-MM-DD (local time). */
export function weekKey(d: Date = new Date()): string {
  const day = (d.getDay() + 6) % 7; // Mon=0
  const m = new Date(d);
  m.setDate(d.getDate() - day);
  const y = m.getFullYear();
  const mo = String(m.getMonth() + 1).padStart(2, "0");
  const da = String(m.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

export function ruleForWeek(key: string): WeeklyRule {
  const [y, m, d] = key.split("-").map(Number);
  const weeks = Math.floor(Date.UTC(y, m - 1, d) / (7 * 86400000));
  return WEEKLY_RULES[((weeks % WEEKLY_RULES.length) + WEEKLY_RULES.length) % WEEKLY_RULES.length];
}
