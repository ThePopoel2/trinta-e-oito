"use client";
import { useEffect } from "react";
import Link from "next/link";
import { todayKey, WinTier } from "@/engine";
import { useDraftStore } from "@/state/draftStore";
import { getDailyResult, getStats, DailyOutcome, Stats } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { GameFlow } from "@/components/GameFlow";
import { CloudLeaderboard } from "@/components/CloudLeaderboard";
import { DailyCalendar } from "@/components/DailyCalendar";
import { currentStreak } from "@/lib/streak";
import { openXShare } from "@/lib/shareX";
import { SITE_URL } from "@/lib/site";

const TIER_LABEL: Record<WinTier, string> = { PERFECT: "Perfect", INVINCIBLE: "Invincible", CHAMPION: "Champion", NONE: "No title" };
const TIER_CLS: Record<WinTier, string> = { PERFECT: "text-gold", INVINCIBLE: "text-chalk", CHAMPION: "text-grass", NONE: "text-chalk-dim" };

export default function DailyPage() {
  const today = todayKey();
  const season = useDraftStore((s) => s.run);
  const resultSaved = useDraftStore((s) => s.resultSaved);
  const played = useClientValue<DailyOutcome | null>(() => getDailyResult(today), null, [today, resultSaved]);
  const stats = useClientValue<Stats | null>(getStats, null, [resultSaved]);

  useEffect(() => {
    const s = useDraftStore.getState();
    if (getDailyResult(today)) return; // already done today
    if (s.mode !== "daily" || s.dailyDate !== today) s.startDaily(today);
  }, [today]);

  if (played && !season) {
    return (
      <div className="mx-auto max-w-md px-5 py-14 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-grass">Liga do Dia · {today}</p>
        <h1 className="mt-3 font-display text-3xl font-bold">Today is done</h1>
        <div className={`mt-4 font-poster text-6xl uppercase leading-none tracking-wide ${TIER_CLS[played.tier]}`}>{TIER_LABEL[played.tier]}</div>
        <div className="mt-1 font-display tnum text-chalk-dim">
          {played.won}W · {played.drawn}D · {played.lost}L · {played.points} pts
        </div>
        {stats && (
          <div className="mt-7 flex justify-center gap-8 font-display tnum">
            <div>
              <div className="text-3xl text-gold">
                {currentStreak(stats.dailyByDate, today) > 0 && "🔥"}
                {currentStreak(stats.dailyByDate, today)}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-chalk-dim">day streak</div>
            </div>
            <div>
              <div className="text-3xl">{stats.longestDailyStreak}</div>
              <div className="text-[11px] uppercase tracking-wider text-chalk-dim">best</div>
            </div>
          </div>
        )}
        {stats && <DailyCalendar byDate={stats.dailyByDate} today={today} />}
        <p className="mt-7 text-sm text-chalk-dim">Come back tomorrow for a new shared challenge.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() =>
              openXShare(
                `38-0 Liga do Dia ${today}: ${TIER_LABEL[played.tier]}\n${played.won}W ${played.drawn}D ${played.lost}L · ${played.points} pts${
                  stats && currentStreak(stats.dailyByDate, today) > 1 ? ` · 🔥${currentStreak(stats.dailyByDate, today)}-day streak` : ""
                }\nSame dice for everyone: ${SITE_URL}/daily`
              )
            }
            className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm font-semibold text-chalk"
          >
            𝕏 Post score
          </button>
          <Link href="/draft" className="rounded-full bg-grass px-5 py-2.5 font-semibold text-pitch-900">Play free mode</Link>
          <Link href="/history" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">Your stats</Link>
        </div>
        <CloudLeaderboard dateKey={today} />
        <p className="mt-4 text-xs text-chalk-dim">
          <Link href="/friends" className="text-gold underline-offset-2 hover:underline">
            👥 Set up a friends league →
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-2xl px-5 pt-6">
        <div className="rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-center">
          <span className="text-[11px] uppercase tracking-[0.3em] text-gold">Liga do Dia · {today}</span>
          <p className="mt-1 text-sm text-chalk-dim">Everyone gets the same rolls today. Draft the best XI you can.</p>
        </div>
      </div>
      <GameFlow />
      <CloudLeaderboard dateKey={today} />
      <p className="mt-4 text-center text-xs text-chalk-dim">
        <Link href="/friends" className="text-gold underline-offset-2 hover:underline">
          👥 Friends league: private table for your group →
        </Link>
      </p>
      <p className="mt-2 pb-8 text-center text-xs text-chalk-dim">
        New daily:{" "}
        <Link href="/grid" className="text-grass underline-offset-2 hover:underline">
          play today&apos;s Immaculate Grid →
        </Link>
      </p>
    </div>
  );
}
