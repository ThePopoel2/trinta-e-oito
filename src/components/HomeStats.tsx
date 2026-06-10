"use client";
import { getStats, EMPTY_STATS } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";

export function HomeStats() {
  const stats = useClientValue(getStats, EMPTY_STATS);
  if (stats.runs === 0) return null;

  return (
    <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 font-display text-sm tnum text-chalk-dim">
      <span>
        <span className="text-chalk">{stats.runs}</span> seasons
      </span>
      {stats.perfect > 0 && (
        <span>
          <span className="text-gold">{stats.perfect}</span> perfect
        </span>
      )}
      {stats.invincible > 0 && (
        <span>
          <span className="text-chalk">{stats.invincible}</span> invincible
        </span>
      )}
      {stats.dailyStreak > 0 && (
        <span>
          <span className="text-gold">{stats.dailyStreak}</span> day streak
        </span>
      )}
    </div>
  );
}
