"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  buildTimeline,
  createRng,
  GoalEvent,
  SeedPlayer,
  prestigeScore,
  teamStrengthFromDraft,
  simulateSeasonByMatchday,
  DEFAULT_PARAMS,
} from "@/engine";
import { useDraftStore } from "@/state/draftStore";
import { Tracker38, TrackerCell } from "./Tracker38";
import { LeagueTable } from "./LeagueTable";
import { LiveMatch } from "./LiveMatch";

const TIER = {
  PERFECT: { label: "PERFECT", sub: "38 wins. 0 losses. 0 draws.", cls: "text-gold" },
  INVINCIBLE: { label: "INVINCIBLE", sub: "Unbeaten across the whole season.", cls: "text-chalk" },
  CHAMPION: { label: "CHAMPION", sub: "Top of the table.", cls: "text-grass" },
  NONE: { label: "Season over", sub: "Not this time. Roll again.", cls: "text-chalk-dim" },
} as const;

interface Live {
  round: number;
  events: GoalEvent[];
  youSide: "home" | "away";
  oppName: string;
}

export function SeasonView() {
  const { season, revealed, autoplay, draft, clubSeasons, mode, seed, opponentBank, advance, playAll, toggleAutoplay, reset } =
    useDraftStore();
  const [live, setLive] = useState<Live | null>(null);
  const [clock, setClock] = useState(0);
  const [copied, setCopied] = useState(false);
  const [verified, setVerified] = useState<boolean | null>(null);

  const playersById = useMemo(() => new Map(clubSeasons.map((c) => [c.id, c.players])), [clubSeasons]);
  const yourPlayers = useMemo<SeedPlayer[]>(() => draft.picks.map((p) => p.player), [draft.picks]);
  const squadStrength = useMemo(() => {
    const s = teamStrengthFromDraft(draft.picks);
    return Math.round((s.att + s.def) / 2);
  }, [draft.picks]);

  const total = season?.matchdays.length ?? 0;
  const youId = season?.yourTeamId ?? "you";

  const nameOf = useCallback(
    (id: string) => (id === youId ? "Your XI" : season?.opponents.find((o) => o.id === id)?.name ?? id),
    [season, youId]
  );

  const startLive = useCallback(
    (round: number) => {
      if (!season || round > total) return;
      const m = season.matchdays[round - 1].yourMatch;
      const youHome = m.homeId === youId;
      const oppId = youHome ? m.awayId : m.homeId;
      const opp = playersById.get(oppId) ?? [];
      const rng = createRng(`tl:${round}:${m.homeGoals}-${m.awayGoals}:${oppId}`);
      const events = buildTimeline(
        m.homeGoals,
        m.awayGoals,
        youHome ? yourPlayers : opp,
        youHome ? opp : yourPlayers,
        rng
      );
      setLive({ round, events, youSide: youHome ? "home" : "away", oppName: nameOf(oppId) });
      setClock(0);
    },
    [season, total, youId, playersById, yourPlayers, nameOf]
  );

  // animate the clock 0 -> 90
  useEffect(() => {
    if (!live || clock >= 90) return;
    const t = setTimeout(() => setClock((c) => Math.min(90, c + 1)), autoplay ? 24 : 48);
    return () => clearTimeout(t);
  }, [live, clock, autoplay]);

  // commit a finished match to the table (brief full-time pause, deferred off the effect)
  useEffect(() => {
    if (!live || clock < 90) return;
    const t = setTimeout(() => {
      advance();
      setLive(null);
    }, 450);
    return () => clearTimeout(t);
  }, [live, clock, advance]);

  // auto-play: chain into the next match
  useEffect(() => {
    if (autoplay && !live && revealed < total) {
      const t = setTimeout(() => startLive(revealed + 1), 650);
      return () => clearTimeout(t);
    }
  }, [autoplay, live, revealed, total, startLive]);

  if (!season) return null;
  const done = revealed >= total && !live;
  const snap = revealed > 0 ? season.matchdays[revealed - 1] : null;

  const cells: TrackerCell[] = season.matchdays.map((md, i) => {
    if (i >= revealed) return { r: null };
    const m = md.yourMatch;
    const youHome = m.homeId === youId;
    const won = (youHome && m.outcome === "home") || (!youHome && m.outcome === "away");
    const r: TrackerCell["r"] = won ? "W" : m.outcome === "draw" ? "D" : "L";
    const opp = nameOf(youHome ? m.awayId : m.homeId);
    const score = youHome ? `${m.homeGoals}-${m.awayGoals}` : `${m.awayGoals}-${m.homeGoals}`;
    return { r, title: `MD${i + 1}: ${score} vs ${opp}` };
  });

  const yourRow = snap?.standings.find((s) => s.teamId === youId);
  const pos = snap ? snap.standings.findIndex((s) => s.teamId === youId) + 1 : null;
  const perfectAlive = !yourRow || (yourRow.lost === 0 && yourRow.drawn === 0);
  const tier = TIER[season.tier];
  const prestige = prestigeScore(season.tier, season.yourRow.points, squadStrength);

  function share() {
    const grid = season!.matchdays.map((md) => {
      const m = md.yourMatch;
      const h = m.homeId === youId;
      const w = (h && m.outcome === "home") || (!h && m.outcome === "away");
      return w ? "🟩" : m.outcome === "draw" ? "🟨" : "🟥";
    });
    const r = season!.yourRow;
    const text = `38-0 — ${season!.tier}\n${r.won}W ${r.drawn}D ${r.lost}L · ${r.points} pts\n${grid.slice(0, 19).join("")}\n${grid.slice(19).join("")}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  function verify() {
    if (!season) return;
    const re = simulateSeasonByMatchday(teamStrengthFromDraft(draft.picks), "you", "Your XI", opponentBank, seed, DEFAULT_PARAMS);
    setVerified(
      re.tier === season.tier &&
        re.yourRow.won === season.yourRow.won &&
        re.yourRow.drawn === season.yourRow.drawn &&
        re.yourRow.lost === season.yourRow.lost
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      {/* HERO */}
      {live ? (
        <LiveMatch oppName={live.oppName} youSide={live.youSide} events={live.events} clock={clock} />
      ) : done ? (
        <div className="reveal rounded-2xl border border-pitch-600/70 bg-pitch-850 p-7 text-center">
          <div className="text-[11px] uppercase tracking-[0.3em] text-chalk-dim">Full season</div>
          <div className={`mt-2 font-display text-5xl font-bold tracking-tight ${tier.cls}`}>{tier.label}</div>
          <div className="mt-2 text-sm text-chalk-dim">{tier.sub}</div>
          <div className="mt-4 font-display text-lg tnum">
            <span className="text-grass">{season.yourRow.won}</span>
            <span className="text-pitch-600"> · </span>
            <span className="text-amber">{season.yourRow.drawn}</span>
            <span className="text-pitch-600"> · </span>
            <span className="text-rust">{season.yourRow.lost}</span>
            <span className="ml-3 text-chalk-dim">{season.yourRow.points} pts</span>
          </div>
          <div className="mt-4 border-t border-pitch-700/60 pt-4">
            <div className="font-display text-2xl font-bold tnum text-gold">
              +{prestige.toLocaleString()}
            </div>
            <div className="text-[11px] uppercase tracking-wider text-chalk-dim">
              prestige · squad strength {squadStrength}
              {squadStrength < 68 ? " · underdog bonus" : ""}
            </div>
          </div>
          <div className="mt-4 border-t border-pitch-700/60 pt-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[10px] text-chalk-dim/70">seed: {seed}</span>
              <button
                onClick={verify}
                className="shrink-0 rounded-full border border-pitch-600 px-3 py-1 text-[11px] text-chalk-dim transition-colors hover:text-chalk"
              >
                {verified === null ? "Verify fairness" : verified ? "✓ Reproduced" : "✗ Mismatch"}
              </button>
            </div>
            {verified !== null && (
              <p className="mt-1.5 text-[10px] leading-relaxed text-chalk-dim/60">
                {verified
                  ? "Re-ran the simulation from this seed and got the identical result."
                  : "Result did not reproduce (the database may have changed)."}
                {mode === "daily" && " The daily seed is public, so anyone can reproduce it."}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-pitch-600/70 bg-pitch-850 p-6">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm tnum text-chalk-dim">
              Matchday {revealed}
              <span className="text-pitch-600">/{total}</span>
            </span>
            <StatusPill perfectAlive={perfectAlive} unbeaten={!!yourRow && yourRow.lost === 0} started={revealed > 0} />
          </div>
          {yourRow ? (
            <div className="mt-3 font-display text-sm tnum text-chalk-dim">
              <span className="text-grass">{yourRow.won}</span>W{" "}
              <span className="text-amber">{yourRow.drawn}</span>D{" "}
              <span className="text-rust">{yourRow.lost}</span>L · {yourRow.points} pts · {pos}
              {pos === 1 ? "st" : pos === 2 ? "nd" : pos === 3 ? "rd" : "th"}
            </div>
          ) : (
            <p className="mt-3 text-sm text-chalk-dim">
              Your eleven against nineteen of history&apos;s best. Kick off when ready.
            </p>
          )}
        </div>
      )}

      {/* CONTROLS */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {live ? (
          <button
            onClick={() => setClock(90)}
            className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk hover:border-grass/50"
          >
            Skip to full time
          </button>
        ) : !done ? (
          <>
            <button
              onClick={() => startLive(revealed + 1)}
              className="rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900 transition-transform duration-200 hover:scale-[1.03]"
            >
              {revealed === 0 ? "Kick off →" : "Next match →"}
            </button>
            <button
              onClick={toggleAutoplay}
              className="rounded-full border border-pitch-600 bg-pitch-700 px-4 py-2.5 text-sm text-chalk-dim hover:text-chalk"
            >
              {autoplay ? "⏸ Pause" : "▶ Auto-play"}
            </button>
            <button
              onClick={() => {
                setLive(null);
                playAll();
              }}
              className="rounded-full border border-pitch-600 bg-pitch-700 px-4 py-2.5 text-sm text-chalk-dim hover:text-chalk"
            >
              Skip to result
            </button>
          </>
        ) : (
          <>
            <button
              onClick={share}
              className="rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900 transition-transform duration-200 hover:scale-[1.03]"
            >
              {copied ? "Copied ✓" : "Share result"}
            </button>
            {mode === "daily" ? (
              <Link
                href="/history"
                className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk hover:border-grass/50"
              >
                Your stats →
              </Link>
            ) : (
              <button
                onClick={reset}
                className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk hover:border-grass/50"
              >
                New draft
              </button>
            )}
          </>
        )}
      </div>

      {/* TRACKER */}
      <div className="rounded-2xl border border-pitch-600/60 bg-pitch-850 p-4">
        <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-chalk-dim">
          <span>38-game tracker</span>
          <span className="flex items-center gap-2">
            <Legend tone="bg-grass" label="W" />
            <Legend tone="bg-amber" label="D" />
            <Legend tone="bg-rust" label="L" />
          </span>
        </div>
        <Tracker38 cells={cells} />
      </div>

      {/* LIVE TABLE */}
      {snap && <LeagueTable standings={snap.standings} youId={youId} />}
    </div>
  );
}

function StatusPill({ perfectAlive, unbeaten, started }: { perfectAlive: boolean; unbeaten: boolean; started: boolean }) {
  if (!started) return <span className="text-xs uppercase tracking-wider text-chalk-dim">Ready</span>;
  if (perfectAlive)
    return (
      <span className="rounded-full bg-gold/15 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-gold">
        ◆ Perfect alive
      </span>
    );
  if (unbeaten)
    return (
      <span className="rounded-full bg-chalk/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-chalk">
        Unbeaten
      </span>
    );
  return (
    <span className="rounded-full bg-rust/15 px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-rust">
      Perfect gone
    </span>
  );
}

function Legend({ tone, label }: { tone: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`inline-block h-2.5 w-2.5 rounded-[2px] ${tone}`} />
      <span className="text-chalk-dim">{label}</span>
    </span>
  );
}
