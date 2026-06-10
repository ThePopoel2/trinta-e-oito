/** Liga do Dia — date-seeded determinism so everyone gets the same dice + opponents today. */

/** Local-date key, YYYY-MM-DD. */
export function todayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** The shared seed for a given day — drives the roll sequence, opponents and match RNG. */
export function dailySeed(dateKey: string): string {
  return `liga-do-dia:${dateKey}`;
}

/** Previous day's key (for streak continuity checks). */
export function yesterdayKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return todayKey(dt);
}
