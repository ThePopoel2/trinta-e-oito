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
    <div className="relative overflow-hidden rounded-2xl border border-pitch-600/70 bg-pitch-850 px-4 py-5 sm:p-6">
      {/* floodlight spill + mowed texture */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_50%_0%,oklch(0.83_0.15_80/0.14),transparent_75%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0,transparent_44px,oklch(0.96_0.01_95/0.02)_44px,oklch(0.96_0.01_95/0.02)_88px)]" />

      {/* VS intro card (kickoff wipe) */}
      {intro && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-pitch-900/95 px-4">
          <div className="vs-card w-full max-w-md">
            <div className="flex items-stretch">
              <span className="flex items-center bg-grass px-3 font-poster text-sm tracking-[0.14em] text-pitch-900">MD {round}</span>
              <span className="min-w-0 flex-1 truncate bg-chalk px-3 py-1.5 font-poster text-2xl uppercase text-pitch-900">{youName}</span>
            </div>
            <div className="my-1 pl-3 font-poster text-xl text-grass">vs</div>
            <div className="flex items-stretch">
              <span className="min-w-0 flex-1 truncate bg-pitch-700 px-3 py-1.5 font-poster text-2xl uppercase text-chalk">{oppName}</span>
            </div>
          </div>
        </div>
      )}

      {/* GOAL lower-third */}
      {banner && !intro && (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10">
          <div className="goal-banner flex items-stretch shadow-[0_20px_40px_oklch(0.06_0.01_165/0.7)]">
            <span
              className={`flex items-center px-3 font-poster text-lg tracking-[0.16em] ${
                banner.side === youSide ? "bg-grass text-pitch-900" : "bg-rust text-chalk"
              }`}
            >
              GOAL
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-2 bg-chalk px-3 py-2 text-pitch-900">
              <span className="truncate font-poster text-lg uppercase">{banner.scorer}</span>
              <span className="text-sm font-semibold">{minuteLabel(banner)}</span>
            </span>
          </div>
        </div>
      )}

      <div className="relative">
        {/* clock */}
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-grass">
            <span className={`h-2 w-2 rounded-full ${ft ? "bg-chalk-dim" : "live-dot bg-rust"}`} />
            Matchday {round}
          </span>
          <span className="bg-pitch-700 px-2.5 py-1 font-poster text-lg leading-none tnum text-grass">
            {ft ? "FT" : `${clock}'`}
          </span>
        </div>

        {/* scoreboard */}
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-5">
          <div className="text-right font-poster text-xl uppercase leading-[1.05] sm:text-2xl">{youName}</div>
          <div className="font-poster text-7xl leading-none tnum sm:text-8xl">
            <span key={`y${youScore}`} className={`score-flash inline-block ${youScore > oppScore ? "text-grass" : ""}`}>
              {youScore}
            </span>
            <span className="mx-1 text-grass/70">–</span>
            <span key={`o${oppScore}`} className={`score-flash inline-block ${oppScore > youScore ? "text-rust" : ""}`}>
              {oppScore}
            </span>
          </div>
          <div className="font-poster text-xl uppercase leading-[1.05] text-chalk-dim sm:text-2xl">{oppName}</div>
        </div>

        {/* match progress with half-time tick */}
        <div className="relative mt-5 h-1 overflow-hidden bg-pitch-700">
          <div className="absolute left-1/2 top-0 h-full w-px bg-pitch-600" />
          <div
            className="h-full bg-grass transition-[width] duration-100 ease-linear"
            style={{ width: `${Math.min(100, (clock / 90) * 100)}%` }}
          />
        </div>

        {/* event feed */}
        <ol className="mt-3 max-h-48 min-h-[3.5rem] overflow-y-auto">
          {feed.map((item, i) =>
            item.kind === "marker" ? (
              <li
                key={`m-${item.label}`}
                className="reveal py-1.5 text-center text-[10px] uppercase tracking-[0.25em] text-chalk-dim/60"
              >
                {item.label}
              </li>
            ) : (
              <li
                key={`g-${item.sort}-${i}`}
                className="reveal grid min-h-11 grid-cols-[3rem_3.25rem_minmax(0,1fr)] items-center gap-2 border-b border-pitch-700 text-sm"
              >
                <span className="font-poster text-lg tnum text-chalk-dim">{minuteLabel(item.e)}</span>
                <span
                  className={`py-0.5 text-center font-poster text-xs tracking-[0.12em] ${
                    item.e.side === youSide ? "bg-grass text-pitch-900" : "bg-rust text-chalk"
                  }`}
                >
                  GOAL
                </span>
                <span className="truncate">
                  <span className="font-semibold text-chalk">{item.e.scorer}</span>{" "}
                  <span className="text-chalk-dim">({item.e.side === youSide ? youName : oppName})</span>
                </span>
              </li>
            )
          )}
        </ol>
      </div>
    </div>
  );
}
