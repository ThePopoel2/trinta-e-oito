"use client";
import { useState } from "react";
import Link from "next/link";
import { WinTier } from "@/engine";
import { getRuns, getStats, clearAll, RunRecord, EMPTY_STATS } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { SyncPanel } from "@/components/SyncPanel";
import { achievements, Achievement } from "@/lib/achievements";

const TIER_LABEL: Record<WinTier, string> = { PERFECT: "Perfect", INVINCIBLE: "Invincible", CHAMPION: "Champion", NONE: "—" };
const TIER_CLS: Record<WinTier, string> = { PERFECT: "text-gold", INVINCIBLE: "text-chalk", CHAMPION: "text-grass", NONE: "text-chalk-dim" };

function Stat({ value, label, tone = "" }: { value: number; label: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-pitch-600/60 bg-pitch-850 p-4 text-center">
      <div className={`font-display text-3xl font-bold tnum ${tone}`}>{value}</div>
      <div className="mt-1 text-[11px] uppercase tracking-wider text-chalk-dim">{label}</div>
    </div>
  );
}

function MiniGrid({ grid }: { grid: string }) {
  return (
    <div className="flex flex-wrap gap-[2px]">
      {grid.split("").map((c, i) => (
        <span
          key={i}
          className={`h-2 w-2 rounded-[1px] ${c === "W" ? "bg-grass" : c === "D" ? "bg-amber" : "bg-rust"}`}
        />
      ))}
    </div>
  );
}

export default function HistoryPage() {
  const [tick, setTick] = useState(0);
  const runs = useClientValue<RunRecord[]>(getRuns, [], [tick]);
  const stats = useClientValue(getStats, EMPTY_STATS, [tick]);
  const honours = useClientValue<Achievement[]>(achievements, [], [tick]);
  const earned = honours.filter((a) => a.earned).length;

  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="font-display text-2xl font-bold">Your record</h1>

      {stats.runs > 0 && (
        <div className="mt-4 rounded-2xl border border-gold/30 bg-gold/5 p-5 text-center">
          <div className="font-display text-4xl font-bold tnum text-gold">{stats.totalPrestige.toLocaleString()}</div>
          <div className="text-[11px] uppercase tracking-wider text-chalk-dim">
            total prestige · best run {stats.bestPrestige.toLocaleString()}
          </div>
        </div>
      )}

      <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
        <Stat value={stats.runs} label="seasons" />
        <Stat value={stats.perfect} label="perfect" tone="text-gold" />
        <Stat value={stats.invincible} label="invincible" />
        <Stat value={stats.champion} label="champion" tone="text-grass" />
        <Stat value={stats.dailyStreak} label="streak" tone="text-gold" />
        <Stat value={stats.longestDailyStreak} label="best streak" />
      </div>

      {honours.length > 0 && (
        <section className="mt-8">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-sm uppercase tracking-wider text-chalk-dim">Honours board</h2>
            <span className="font-display text-sm tnum text-chalk-dim">
              {earned}<span className="text-pitch-600">/{honours.length}</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {honours.map((a) => (
              <div
                key={a.id}
                title={a.desc}
                className={`rounded-xl border p-3 ${
                  a.earned ? "border-gold/50 bg-gold/5" : "border-pitch-600/40 bg-pitch-850 opacity-50"
                }`}
              >
                <div className="text-xl">{a.earned ? a.icon : "🔒"}</div>
                <div className={`mt-1 text-xs font-semibold ${a.earned ? "text-gold" : "text-chalk-dim"}`}>{a.name}</div>
                <div className="mt-0.5 text-[10px] leading-snug text-chalk-dim/80">{a.desc}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {runs.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-pitch-600/60 bg-pitch-850 p-10 text-center">
          <p className="text-chalk-dim">No seasons yet.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/daily" className="rounded-full bg-gold px-5 py-2.5 font-semibold text-pitch-900">Today&apos;s challenge</Link>
            <Link href="/draft" className="rounded-full bg-grass px-5 py-2.5 font-semibold text-pitch-900">Free play</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 mb-2 flex items-center justify-between">
            <h2 className="font-display text-sm uppercase tracking-wider text-chalk-dim">History</h2>
            <button
              onClick={() => {
                clearAll();
                setTick((t) => t + 1);
              }}
              className="text-xs text-chalk-dim/60 hover:text-rust"
            >
              Clear
            </button>
          </div>
          <ul className="space-y-2">
            {runs.map((r) => {
              const top = [...r.xi].sort((a, b) => b.ovr - a.ovr).slice(0, 3).map((p) => p.name).join(", ");
              return (
                <li key={r.id} className="rounded-xl border border-pitch-600/60 bg-pitch-850 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-display font-bold ${TIER_CLS[r.tier]}`}>{TIER_LABEL[r.tier]}</span>
                        {r.mode !== "free" && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                              r.mode === "daily" ? "bg-gold/15 text-gold" : "bg-grass/15 text-grass"
                            }`}
                          >
                            {r.mode}
                          </span>
                        )}
                        <span className="font-display text-sm tnum text-chalk-dim">
                          {r.won}-{r.drawn}-{r.lost} · {r.points}pts
                        </span>
                        <span className="font-display text-sm tnum text-gold">+{r.prestige.toLocaleString()}</span>
                      </div>
                      <div className="mt-1 truncate text-xs text-chalk-dim">
                        {r.formation} · {r.dateKey} · {top}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <MiniGrid grid={r.grid} />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <SyncPanel onMerged={() => setTick((t) => t + 1)} />
    </div>
  );
}
