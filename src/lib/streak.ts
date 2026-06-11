import { yesterdayKey } from "@/engine";
import { DailyOutcome } from "@/state/storage";

/** Streak as of today: consecutive played days ending today (or yesterday, when
 * today's daily is still open — an unplayed today never breaks the chain early). */
export function currentStreak(byDate: Record<string, DailyOutcome>, today: string): number {
  let cursor = byDate[today] ? today : yesterdayKey(today);
  let n = 0;
  while (byDate[cursor]) {
    n++;
    cursor = yesterdayKey(cursor);
  }
  return n;
}
