"use client";
import { useEffect, useState } from "react";
import { useDraftStore } from "@/state/draftStore";
import { Tracker38, TrackerCell } from "./Tracker38";
import { LeagueTable } from "./LeagueTable";

const TIER = {
  PERFECT: { label: "PERFECT", sub: "38 wins. 0 losses. 0 draws.", cls: "text-gold" },
  INVINCIBLE: { label: "INVINCIBLE", sub: "Unbeaten across the whole season.", cls: "text-chalk" },
  CHAMPION: { label: "CHAMPION", sub: "Top of the table.", cls: "text-grass" },
  NONE: { label: "Season over", sub: "Not this time. Roll again.", cls: "text-chalk-dim" },
} as const;

export function SeasonView() {
  const { season, revealed, autoplay, advance, playAll, toggleAutoplay, reset } = useDraftStore();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!season || !autoplay || revealed >= season.matchdays.length) return;
    const t = setTimeout(advance, 520);
    return () => clearTimeout(t);
  }, [season, autoplay, revealed, advance]);

  if (!season) return null;

  const total = season.matchdays.length;
  const done = revealed >= total;
  const snap = revealed > 0 ? season.matchdays[revealed - 1] : null;
  const youId = season.yourTeamId;
  const nameOf = (id: string) =>
    id === youId ? "Your XI" : season.opponents.find((o) => o.id === id)?.name ?? id;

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

  const cur = snap?.yourMatch;
  const curYouHome = cur ? cur.homeId === youId : false;
  const curWon = cur && ((curYouHome && cur.outcome === "home") || (!curYouHome && cur.outcome === "away"));
  const curDraw = cur?.outcome === "draw";
  const curScore = cur ? (curYouHome ? `${cur.homeGoals}–${cur.awayGoals}` : `${cur.awayGoals}–${cur.homeGoals}`) : "";
  const curOpp = cur ? nameOf(curYouHome ? cur.awayId : cur.homeId) : "";

  function share() {
    const grid = season!.matchdays.map((md) => {
      const m = md.yourMatch;
      const h = m.homeId === youId;
      const w = (h && m.outcome === "home") || (!h && m.outcome === "away");
      return w ? "🟩" : m.outcome === "draw" ? "🟨" : "🟥";
    });
    const r = season!.yourRow;
    const text = `38-0 — ${season!.tier}\n${r.won}W ${r.drawn}D ${r.lost}L · ${r.points} pts\n${grid
      .slice(0, 19)
      .join("")}\n${grid.slice(19).join("")}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  const tier = TIER[season.tier];

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      {/* HERO */}
      {done ? (
        <div className="reveal rounded-2xl border border-pitch-600/70 bg-pitch-850 p-7 text-center">
          <div className="text-[11px] uppercase tracking-[0.3em] text-chalk-dim">Full time</div>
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

          {cur ? (
            <div className="reveal mt-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] uppercase tracking-wider text-chalk-dim">
                  {curYouHome ? "Home" : "Away"} vs
                </div>
                <div className="truncate font-display text-xl font-semibold">{curOpp}</div>
              </div>
              <div className="text-center">
                <div className="font-display text-4xl font-bold tnum">{curScore}</div>
                <div
                  className={`mt-0.5 text-xs font-bold uppercase tracking-wider ${
                    curWon ? "text-grass" : curDraw ? "text-amber" : "text-rust"
                  }`}
                >
                  {curWon ? "Win" : curDraw ? "Draw" : "Loss"}
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-chalk-dim">
              Your eleven is set against nineteen of history&apos;s best. Kick off when ready.
            </p>
          )}

          {yourRow && (
            <div className="mt-4 border-t border-pitch-700/60 pt-3 font-display text-sm tnum text-chalk-dim">
              <span className="text-grass">{yourRow.won}</span>W{" "}
              <span className="text-amber">{yourRow.drawn}</span>D{" "}
              <span className="text-rust">{yourRow.lost}</span>L · {yourRow.points} pts · {pos}
              {pos === 1 ? "st" : pos === 2 ? "nd" : pos === 3 ? "rd" : "th"}
            </div>
          )}
        </div>
      )}

      {/* CONTROLS */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {!done ? (
          <>
            <button
              onClick={advance}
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
              onClick={playAll}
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
            <button
              onClick={reset}
              className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk hover:border-grass/50"
            >
              New draft
            </button>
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

function StatusPill({
  perfectAlive,
  unbeaten,
  started,
}: {
  perfectAlive: boolean;
  unbeaten: boolean;
  started: boolean;
}) {
  if (!started)
    return <span className="text-xs uppercase tracking-wider text-chalk-dim">Ready</span>;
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
