import { GoalEvent, minuteLabel } from "@/engine";

type FeedItem =
  | { kind: "goal"; sort: number; e: GoalEvent }
  | { kind: "marker"; sort: number; label: string };

export function LiveMatch({
  oppName,
  youSide,
  events,
  clock,
}: {
  oppName: string;
  youSide: "home" | "away";
  events: GoalEvent[];
  clock: number;
}) {
  const shown = events.filter((e) => e.minute <= clock);
  const youScore = shown.filter((e) => e.side === youSide).length;
  const oppScore = shown.length - youScore;
  const ft = clock >= 90;
  const half = clock >= 45;

  const feed: FeedItem[] = [
    { kind: "marker" as const, sort: 0.5, label: "Kick-off" },
    ...shown.map((e) => ({ kind: "goal" as const, sort: e.minute + e.stoppage * 0.01, e })),
    ...(half ? [{ kind: "marker" as const, sort: 45.49, label: "Half-time" }] : []),
    ...(ft ? [{ kind: "marker" as const, sort: 90.99, label: "Full-time" }] : []),
  ].sort((a, b) => b.sort - a.sort);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-pitch-600/70 bg-pitch-850 p-6">
      {/* stadium texture */}
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0,transparent_44px,oklch(0.6_0.08_162/0.025)_44px,oklch(0.6_0.08_162/0.025)_88px)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(60%_100%_at_50%_0%,oklch(0.5_0.08_162/0.18),transparent_75%)]" />

      <div className="relative">
        {/* clock */}
        <div className="flex items-center justify-center gap-2">
          <span className={`h-2 w-2 rounded-full ${ft ? "bg-chalk-dim" : "animate-pulse bg-rust"}`} />
          <span className="font-display text-sm font-semibold tnum tracking-widest text-chalk-dim">
            {ft ? "FULL TIME" : `${clock}'`}
          </span>
        </div>

        {/* scoreboard */}
        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="truncate text-right font-display text-lg font-semibold">Your XI</div>
          <div className="font-display text-5xl font-bold tnum">
            <span
              key={`y${youScore}`}
              className={`score-flash inline-block ${youScore > oppScore ? "text-grass" : ""}`}
            >
              {youScore}
            </span>
            <span className="mx-1.5 text-pitch-600">–</span>
            <span
              key={`o${oppScore}`}
              className={`score-flash inline-block ${oppScore > youScore ? "text-rust" : ""}`}
            >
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
              <div key={`m-${item.label}`} className="reveal py-0.5 text-center text-[10px] uppercase tracking-[0.25em] text-chalk-dim/50">
                {item.label}
              </div>
            ) : (
              <div
                key={`g-${item.sort}-${i}`}
                className={`reveal flex items-center gap-2 text-sm ${item.e.side === youSide ? "" : "opacity-80"}`}
              >
                <span className="w-12 shrink-0 text-right font-display tnum text-chalk-dim">
                  {minuteLabel(item.e)}
                </span>
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.e.side === youSide ? "bg-grass" : "bg-rust"}`} />
                <span className="truncate">
                  <span className="font-medium text-chalk">⚽ {item.e.scorer}</span>{" "}
                  <span className="text-chalk-dim">({item.e.side === youSide ? "Your XI" : oppName})</span>
                </span>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
