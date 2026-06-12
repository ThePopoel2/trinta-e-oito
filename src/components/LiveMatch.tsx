"use client";
import { useEffect, useState } from "react";
import { GoalEvent, minuteLabel } from "@/engine";
import { buzz } from "@/lib/haptics";
import { playGoal, playWhistle } from "@/lib/sound";

type FeedItem =
  | { kind: "goal"; sort: number; e: GoalEvent }
  | { kind: "marker"; sort: number; label: string };

export function LiveMatch({
  round,
  oppName,
  youSide,
  events,
  clock,
  intro,
  youName = "Your XI",
}: {
  round: number;
  oppName: string;
  youSide: "home" | "away";
  events: GoalEvent[];
  clock: number;
  intro: boolean;
  youName?: string;
}) {
  const shown = events.filter((e) => e.minute <= clock);
  const youScore = shown.filter((e) => e.side === youSide).length;
  const oppScore = shown.length - youScore;
  const ft = clock >= 90;
  const count = shown.length;
  const latest = count > 0 ? shown[count - 1] : null;

  // GOAL lower-third: fires when a new goal lands during live play.
  // At full time (skip reveals goals in a batch) the result whistle owns the
  // audio — otherwise a late opponent consolation mis-colors a win.
  const [banner, setBanner] = useState<GoalEvent | null>(null);
  useEffect(() => {
    if (!latest || clock <= 0) return;
    if (!ft) {
      playGoal(latest.side === youSide);
      buzz(latest.side === youSide ? [25, 40, 25] : 60);
    }
    const show = setTimeout(() => setBanner(latest), 0);
    const hide = setTimeout(() => setBanner(null), 2050);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  // full-time whistle, flavored by the result
  useEffect(() => {
    if (!ft) return;
    playWhistle(youScore > oppScore ? "win" : youScore === oppScore ? "draw" : "loss");
    buzz(youScore > oppScore ? [30, 60, 30, 60, 60] : 40);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ft]);

  const feed: FeedItem[] = [
    { kind: "marker" as const, sort: 0.5, label: "Kick-off" },
    ...shown.map((e) => ({ kind: "goal" as const, sort: e.minute + e.stoppage * 0.01, e })),
    ...(clock >= 45 ? [{ kind: "marker" as const, sort: 45.49, label: "Half-time" }] : []),
    ...(ft ? [{ kind: "marker" as const, sort: 90.99, label: "Full-time" }] : []),
  ].sort((a, b) => b.sort - a.sort);

  return (
    <div className="relative overflow-hidden rounded-lg border border-pitch-600/70 border-t-2 border-t-grass/60 bg-pitch-850 p-6">
      {/* stadium texture */}
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0,transparent_44px,oklch(0.6_0.08_162/0.03)_44px,oklch(0.6_0.08_162/0.03)_88px)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(60%_100%_at_50%_0%,oklch(0.5_0.08_162/0.2),transparent_75%)]" />

      {/* VS intro card (kickoff wipe) */}
      {intro && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-pitch-900/92">
          <div className="vs-card text-center">
            <div className="chip-skew bg-grass text-pitch-900">
              <span>Matchday {round}</span>
            </div>
            <div className="mt-4 font-display text-3xl font-bold leading-tight">
              {youName}
              <span className="mx-3 font-display text-xl font-bold text-gold">vs</span>
              {oppName}
            </div>
          </div>
        </div>
      )}

      {/* GOAL lower-third */}
      {banner && !intro && (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10">
          <div
            className={`goal-banner flex items-center gap-3 rounded-[3px] px-4 py-2.5 ${
              banner.side === youSide ? "bg-grass text-pitch-900" : "bg-rust text-chalk"
            }`}
          >
            <span className="inline-block skew-x-[10deg] font-display text-lg font-bold uppercase tracking-widest">
              ⚽ Goal
            </span>
            <span className="inline-block skew-x-[10deg] truncate text-sm font-semibold">
              {banner.scorer} {minuteLabel(banner)}
            </span>
          </div>
        </div>
      )}

      <div className="relative">
        {/* clock */}
        <div className="flex items-center justify-center gap-2">
          <span className={`h-2 w-2 rounded-full ${ft ? "bg-chalk-dim" : "animate-pulse bg-rust"}`} />
          <span className="font-display text-sm font-semibold tracking-widest tnum text-chalk-dim">
            {ft ? "FULL TIME" : `${clock}'`}
          </span>
        </div>

        {/* scoreboard */}
        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="truncate text-right font-display text-lg font-semibold">{youName}</div>
          <div className="font-poster text-6xl leading-none tracking-wide tnum">
            <span key={`y${youScore}`} className={`score-flash inline-block ${youScore > oppScore ? "text-grass" : ""}`}>
              {youScore}
            </span>
            <span className="mx-2 text-pitch-600">–</span>
            <span key={`o${oppScore}`} className={`score-flash inline-block ${oppScore > youScore ? "text-rust" : ""}`}>
              {oppScore}
            </span>
          </div>
          <div className="truncate font-display text-lg font-semibold text-chalk-dim">{oppName}</div>
        </div>

        {/* match progress with half-time tick */}
        <div className="relative mt-4 h-1 overflow-hidden rounded-full bg-pitch-700">
          <div className="absolute left-1/2 top-0 h-full w-px bg-pitch-600" />
          <div
            className="h-full rounded-full bg-grass/70 transition-[width] duration-100 ease-linear"
            style={{ width: `${Math.min(100, (clock / 90) * 100)}%` }}
          />
        </div>

        {/* event feed */}
        <div className="mt-4 max-h-44 min-h-[3.5rem] space-y-1.5 overflow-y-auto">
          {feed.map((item, i) =>
            item.kind === "marker" ? (
              <div
                key={`m-${item.label}`}
                className="reveal py-0.5 text-center text-[10px] uppercase tracking-[0.25em] text-chalk-dim/50"
              >
                {item.label}
              </div>
            ) : (
              <div
                key={`g-${item.sort}-${i}`}
                className={`reveal flex items-center gap-2 text-sm ${item.e.side === youSide ? "" : "opacity-80"}`}
              >
                <span className="w-12 shrink-0 text-right font-display tnum text-chalk-dim">{minuteLabel(item.e)}</span>
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.e.side === youSide ? "bg-grass" : "bg-rust"}`} />
                <span className="truncate">
                  <span className="font-medium text-chalk">⚽ {item.e.scorer}</span>{" "}
                  <span className="text-chalk-dim">({item.e.side === youSide ? youName : oppName})</span>
                </span>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
