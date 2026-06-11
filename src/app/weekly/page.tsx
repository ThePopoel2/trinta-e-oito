"use client";
import { useEffect } from "react";
import Link from "next/link";
import { WinTier } from "@/engine";
import { weekKey, ruleForWeek } from "@/lib/weekly";
import { useDraftStore } from "@/state/draftStore";
import { getWeeklyResult, WeeklyOutcome } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { GameFlow } from "@/components/GameFlow";

const TIER_LABEL: Record<WinTier, string> = { PERFECT: "Perfect", INVINCIBLE: "Invincible", CHAMPION: "Champion", NONE: "No title" };
const TIER_CLS: Record<WinTier, string> = { PERFECT: "text-gold", INVINCIBLE: "text-chalk", CHAMPION: "text-grass", NONE: "text-chalk-dim" };

export default function WeeklyPage() {
  const key = weekKey();
  const rule = ruleForWeek(key);
  const run = useDraftStore((s) => s.run);
  const resultSaved = useDraftStore((s) => s.resultSaved);
  const played = useClientValue<WeeklyOutcome | null>(() => getWeeklyResult(key), null, [key, resultSaved]);

  useEffect(() => {
    if (getWeeklyResult(key)) return;
    const s = useDraftStore.getState();
    if (s.mode !== "weekly" || s.weeklyKey !== key) s.startWeekly(key, ruleForWeek(key));
  }, [key]);

  if (played && !run) {
    return (
      <div className="mx-auto max-w-md px-5 py-14 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-grass">The Weekly · week of {key}</p>
        <h1 className="mt-3 font-display text-3xl font-bold">This week is done</h1>
        <div className={`mt-4 font-poster text-6xl uppercase leading-none tracking-wide ${TIER_CLS[played.tier]}`}>{TIER_LABEL[played.tier]}</div>
        <div className="mt-1 font-display tnum text-chalk-dim">
          {played.points} pts · <span className="text-gold">+{played.prestige.toLocaleString()}</span> prestige
        </div>
        <p className="mt-6 text-sm text-chalk-dim">A new ruleset drops every Monday.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/daily" className="rounded-full bg-gold px-5 py-2.5 font-semibold text-pitch-900">Today&apos;s daily</Link>
          <Link href="/play" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">Game modes</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-2xl px-5 pt-6">
        <div className="rounded-xl border border-grass/30 bg-grass/5 px-4 py-3 text-center">
          <span className="text-[11px] uppercase tracking-[0.3em] text-grass">The Weekly · {rule.label}</span>
          <p className="mt-1 text-sm text-chalk-dim">
            {rule.desc} Same seed for everyone all week. One attempt.
          </p>
        </div>
      </div>
      <GameFlow />
    </div>
  );
}
