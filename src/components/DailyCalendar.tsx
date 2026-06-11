"use client";
import { WinTier } from "@/engine";
import { DailyOutcome } from "@/state/storage";

const TIER_DOT: Record<WinTier, string> = {
  PERFECT: "bg-gold text-pitch-900",
  INVINCIBLE: "bg-chalk text-pitch-900",
  CHAMPION: "bg-grass text-pitch-900",
  NONE: "bg-pitch-700 text-chalk-dim",
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Wordle-style month view of your daily results. `today` is a YYYY-MM-DD key. */
export function DailyCalendar({ byDate, today }: { byDate: Record<string, DailyOutcome>; today: string }) {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)); // 1-based
  const days = new Date(year, month, 0).getDate();
  const padding = (new Date(year, month - 1, 1).getDay() + 6) % 7; // Monday-first
  const key = (d: number) => `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  return (
    <div className="mx-auto mt-8 max-w-[19rem]">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-[11px] uppercase tracking-wider text-chalk-dim">{MONTHS[month - 1]} {year}</span>
        <span className="flex items-center gap-2 text-[10px] text-chalk-dim/70">
          <span className="inline-block h-2 w-2 rounded-full bg-gold" /> perfect
          <span className="inline-block h-2 w-2 rounded-full bg-grass" /> title
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <div key={i} className="text-center text-[10px] text-chalk-dim/50">{d}</div>
        ))}
        {Array.from({ length: padding }, (_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const d = i + 1;
          const k = key(d);
          const outcome = byDate[k];
          const isToday = k === today;
          const future = k > today;
          return (
            <div
              key={k}
              title={outcome ? `${k}: ${outcome.tier} · ${outcome.points} pts` : k}
              className={`grid h-8 place-items-center rounded-lg text-[11px] font-semibold tnum ${
                outcome ? TIER_DOT[outcome.tier] : future ? "text-chalk-dim/25" : "bg-pitch-850 text-chalk-dim/50"
              } ${isToday ? "ring-1 ring-grass/70" : ""}`}
            >
              {d}
            </div>
          );
        })}
      </div>
    </div>
  );
}
