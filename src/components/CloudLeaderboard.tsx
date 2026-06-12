"use client";
import { useEffect, useState } from "react";
import { supabaseEnabled, fetchDailyLeaderboard, submitDaily, deviceId, LeaderRow } from "@/lib/cloud";
import { getRuns } from "@/state/storage";

export function CloudLeaderboard({ dateKey }: { dateKey: string }) {
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseEnabled) return;
    fetchDailyLeaderboard(dateKey).then((r) => {
      setRows(r);
      setLoading(false);
      setName(localStorage.getItem("t38.name") ?? "");
    });
  }, [dateKey]);

  if (!supabaseEnabled) {
    return (
      <div className="mx-auto mt-6 max-w-2xl px-5">
        <div className="rounded-xl border border-pitch-600/50 bg-pitch-850 px-4 py-3 text-center text-xs text-chalk-dim/70">
          Global leaderboard is off. Add a Supabase project to switch it on — see{" "}
          <span className="text-chalk-dim">SUPABASE_SETUP.md</span>.
        </div>
      </div>
    );
  }

  const todayRun = getRuns().find((r) => r.mode === "daily" && r.dateKey === dateKey);

  async function submit() {
    if (!todayRun || !name.trim()) return;
    localStorage.setItem("t38.name", name.trim());
    const err = await submitDaily(dateKey, deviceId(), name.trim(), {
      tier: todayRun.tier,
      points: todayRun.points,
      prestige: todayRun.prestige,
      grid: todayRun.grid,
    });
    if (err) {
      setError(`Submit failed: ${err}`);
      return;
    }
    setError(null);
    setSubmitted(true);
    fetchDailyLeaderboard(dateKey).then(setRows);
  }

  return (
    <div className="mx-auto mt-6 max-w-2xl space-y-3 px-5">
      {todayRun && !submitted && (
        <div className="flex items-center gap-2 rounded-xl border border-pitch-600/60 bg-pitch-850 p-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            placeholder="Your name"
            className="min-w-0 flex-1 rounded-lg bg-pitch-700 px-3 py-2 text-sm text-chalk outline-none"
          />
          <button
            onClick={submit}
            disabled={!name.trim()}
            className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-pitch-900 disabled:opacity-40"
          >
            Submit today
          </button>
        </div>
      )}

      {error && <p className="text-center text-xs text-rust">{error}</p>}

      <div className="overflow-hidden rounded-2xl border border-pitch-600/60">
        <div className="bg-pitch-800 px-4 py-2 text-[11px] uppercase tracking-wider text-chalk-dim">
          Global leaderboard · {dateKey}
        </div>
        {loading ? (
          <div className="animate-pulse divide-y divide-pitch-700/50">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between px-4 py-2.5">
                <div className="h-3.5 w-32 rounded bg-pitch-700" />
                <div className="h-3.5 w-12 rounded bg-pitch-700" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="px-4 py-5 text-center text-sm text-chalk-dim/60">No entries yet today.</p>
        ) : (
          <ol className="divide-y divide-pitch-700/50">
            {rows.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-2 px-4 py-2 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="w-5 text-right tnum text-chalk-dim">{i + 1}</span>
                  <span className="truncate text-chalk">{r.player_name}</span>
                </span>
                <span className="font-display tnum text-gold">+{r.prestige.toLocaleString()}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
