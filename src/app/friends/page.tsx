"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { todayKey } from "@/engine";
import {
  supabaseEnabled, deviceId, leagueCreate, leagueJoin, fetchMyLeagues, fetchLeagueStandings,
  League, LeagueStanding,
} from "@/lib/cloud";

const TIER_CLS: Record<string, string> = {
  PERFECT: "text-gold",
  INVINCIBLE: "text-chalk",
  CHAMPION: "text-grass",
  NONE: "text-chalk-dim/60",
};

/** YYYY-MM-DD key 29 days before today: a rolling 30-day season. */
function sinceKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 29);
  return todayKey(d);
}

function FriendsInner() {
  const params = useSearchParams();
  const joinParam = params.get("join") ?? "";

  const [name, setName] = useState("");
  const [leagues, setLeagues] = useState<League[]>([]);
  const [active, setActive] = useState<League | null>(null);
  const [standings, setStandings] = useState<LeagueStanding[] | null>(null);
  const [createName, setCreateName] = useState("");
  const [joinCode, setJoinCode] = useState(joinParam);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(() => {
    fetchMyLeagues(deviceId()).then((ls) => {
      setLeagues(ls);
      // returning visitors land straight on their table
      setActive((a) => a ?? ls[0] ?? null);
    });
  }, []);

  useEffect(() => {
    if (!supabaseEnabled) return;
    const t = setTimeout(() => setName(localStorage.getItem("t38.name") ?? ""), 0);
    refresh();
    return () => clearTimeout(t);
  }, [refresh]);

  // invite links join in one click when a manager name is already saved
  const [autoJoined, setAutoJoined] = useState(false);
  useEffect(() => {
    if (!supabaseEnabled || !joinParam || autoJoined) return;
    const saved = (localStorage.getItem("t38.name") ?? "").trim();
    if (!saved) return; // first-timers confirm their name via the form
    setAutoJoined(true);
    leagueJoin(joinParam, deviceId(), saved).then((res) => {
      if (typeof res === "string") {
        setError(res);
        return;
      }
      setJoinCode("");
      setLeagues((ls) => (ls.some((l) => l.id === res.id) ? ls : [...ls, res]));
      setActive(res);
    });
  }, [joinParam, autoJoined]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const t = setTimeout(() => {
      if (!cancelled) setStandings(null);
    }, 0);
    fetchLeagueStandings(active.id, sinceKey()).then((s) => {
      if (!cancelled) setStandings(s);
    });
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [active]);

  async function act(fn: () => Promise<League | string>) {
    const n = name.trim();
    if (!n) {
      setError("Pick a manager name first.");
      return;
    }
    localStorage.setItem("t38.name", n);
    setBusy(true);
    setError(null);
    const res = await fn();
    setBusy(false);
    if (typeof res === "string") {
      setError(res);
      return;
    }
    setJoinCode("");
    setCreateName("");
    refresh();
    setActive(res);
  }

  if (!supabaseEnabled) {
    return (
      <p className="mt-8 rounded-xl border border-pitch-600/50 bg-pitch-850 px-4 py-3 text-center text-sm text-chalk-dim">
        Friends leagues need the cloud, which is currently off.
      </p>
    );
  }

  const invite = active ? `${typeof location !== "undefined" ? location.origin : ""}/friends?join=${active.code}` : "";

  return (
    <div className="space-y-6">
      {/* manager name */}
      <div className="flex items-center gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 24))}
          placeholder="Your manager name"
          maxLength={24}
          className="min-w-0 flex-1 rounded-lg bg-pitch-700 px-3 py-2 text-sm text-chalk outline-none ring-1 ring-pitch-600 focus:ring-grass/60"
        />
      </div>

      {/* create + join */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-pitch-600/60 bg-pitch-850 p-4">
          <div className="text-[11px] uppercase tracking-wider text-chalk-dim">Start a league</div>
          <div className="mt-2 flex gap-2">
            <input
              value={createName}
              onChange={(e) => setCreateName(e.target.value.slice(0, 24))}
              placeholder="League name"
              maxLength={24}
              className="min-w-0 flex-1 rounded-lg bg-pitch-700 px-3 py-2 text-sm text-chalk outline-none ring-1 ring-pitch-600 focus:ring-grass/60"
            />
            <button
              disabled={busy || !createName.trim()}
              onClick={() => act(() => leagueCreate(createName.trim(), deviceId(), name.trim()))}
              className="shrink-0 rounded-full bg-grass px-4 py-2 text-sm font-semibold text-pitch-900 disabled:opacity-40"
            >
              Create
            </button>
          </div>
        </div>
        <div className="rounded-2xl border border-pitch-600/60 bg-pitch-850 p-4">
          <div className="text-[11px] uppercase tracking-wider text-chalk-dim">Join with a code</div>
          <div className="mt-2 flex gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
              placeholder="ABC123"
              maxLength={6}
              className="min-w-0 flex-1 rounded-lg bg-pitch-700 px-3 py-2 font-mono text-sm uppercase tracking-[0.2em] text-chalk outline-none ring-1 ring-pitch-600 focus:ring-grass/60"
            />
            <button
              disabled={busy || joinCode.trim().length !== 6}
              onClick={() => act(() => leagueJoin(joinCode, deviceId(), name.trim()))}
              className="shrink-0 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-pitch-900 disabled:opacity-40"
            >
              Join
            </button>
          </div>
        </div>
      </div>
      {error && <p className="text-center text-xs text-rust">{error}</p>}

      {/* my leagues */}
      {leagues.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {leagues.map((l) => (
            <button
              key={l.id}
              onClick={() => setActive(l)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active?.id === l.id ? "bg-grass text-pitch-900" : "bg-pitch-700 text-chalk-dim hover:text-chalk"
              }`}
            >
              {l.name}
            </button>
          ))}
        </div>
      )}

      {/* active league */}
      {active && (
        <div className="overflow-hidden rounded-2xl border border-pitch-600/60">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-pitch-800 px-4 py-3">
            <div>
              <div className="font-display font-bold">{active.name}</div>
              <div className="text-[11px] text-chalk-dim">
                code <span className="font-mono tracking-[0.2em] text-chalk">{active.code}</span> · last 30 dailies
              </div>
            </div>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(invite).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                });
              }}
              className="rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-pitch-900"
            >
              {copied ? "Copied ✓" : "Copy invite link"}
            </button>
          </div>
          {standings === null ? (
            <div className="bg-pitch-850 px-4 py-6 text-center text-sm text-chalk-dim">Loading table…</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-pitch-850 text-left text-[10px] uppercase tracking-wider text-chalk-dim">
                  <th className="px-4 py-2">#</th>
                  <th className="py-2">Manager</th>
                  <th className="py-2 text-center">Days</th>
                  <th className="py-2 text-center">Best</th>
                  <th className="px-4 py-2 text-right">Prestige</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((s, i) => {
                  const me = s.device_id === deviceId();
                  return (
                    <tr key={s.device_id} className={`border-t border-pitch-700/50 ${me ? "bg-grass/10" : ""}`}>
                      <td className="px-4 py-2 font-display tnum text-chalk-dim">{i + 1}</td>
                      <td className="py-2 font-medium">
                        {s.player_name}
                        {me && <span className="ml-1.5 text-[10px] text-grass">you</span>}
                      </td>
                      <td className="py-2 text-center font-display tnum text-chalk-dim">{s.days}</td>
                      <td className={`py-2 text-center text-[11px] font-semibold ${TIER_CLS[s.bestTier] ?? "text-chalk-dim"}`}>
                        {s.bestTier === "NONE" ? "—" : s.bestTier}
                      </td>
                      <td className="px-4 py-2 text-right font-display font-bold tnum text-gold">
                        {s.prestige.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {leagues.length === 0 && !active && (
        <p className="text-center text-xs leading-relaxed text-chalk-dim/70">
          Start a league, send the invite link to the group chat, and every daily result counts
          automatically. Play today&apos;s <Link href="/daily" className="text-grass underline-offset-2 hover:underline">Liga do Dia</Link> to put points on the board.
        </p>
      )}
      <p className="text-center text-[10px] leading-relaxed text-chalk-dim/50">
        No accounts: leagues and results live per device. Play your dailies on the device you
        joined with — joining from a second device adds a separate entry.
      </p>
    </div>
  );
}

export default function FriendsPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-gold text-pitch-900">
        <span>Friends league</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">Your table, your rivals</h1>
      <p className="mt-2 text-sm text-chalk-dim">
        A private leaderboard for your group. Everyone&apos;s daily-challenge results land here
        automatically — rolling 30-day season, winner takes the bragging rights.
      </p>
      <div className="mt-6">
        <Suspense fallback={null}>
          <FriendsInner />
        </Suspense>
      </div>
    </div>
  );
}
