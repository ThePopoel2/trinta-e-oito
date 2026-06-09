import { GoalEvent, minuteLabel } from "@/engine";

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

  return (
    <div className="rounded-2xl border border-pitch-600/70 bg-pitch-850 p-6">
      {/* clock */}
      <div className="flex items-center justify-center gap-2">
        <span className={`h-2 w-2 rounded-full ${ft ? "bg-chalk-dim" : "bg-rust animate-pulse"}`} />
        <span className="font-display text-sm tnum text-chalk-dim">{ft ? "FULL TIME" : `${clock}'`}</span>
      </div>

      {/* scoreboard */}
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="truncate text-right font-display text-lg font-semibold">Your XI</div>
        <div className="font-display text-4xl font-bold tnum">
          <span className={youScore > oppScore ? "text-grass" : ""}>{youScore}</span>
          <span className="mx-1 text-pitch-600">–</span>
          <span className={oppScore > youScore ? "text-rust" : ""}>{oppScore}</span>
        </div>
        <div className="truncate font-display text-lg font-semibold text-chalk-dim">{oppName}</div>
      </div>

      {/* match progress */}
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-pitch-700">
        <div
          className="h-full rounded-full bg-grass/70 transition-[width] duration-100 ease-linear"
          style={{ width: `${Math.min(100, (clock / 90) * 100)}%` }}
        />
      </div>

      {/* goal feed */}
      <div className="mt-4 min-h-[3.5rem] space-y-1.5">
        {shown.length === 0 ? (
          <p className="text-center text-sm text-chalk-dim/60">{ft ? "Goalless." : "Kick off…"}</p>
        ) : (
          shown
            .slice()
            .reverse()
            .map((e, i) => {
              const yours = e.side === youSide;
              return (
                <div
                  key={`${e.minute}-${e.stoppage}-${i}`}
                  className={`reveal flex items-center gap-2 text-sm ${yours ? "" : "opacity-80"}`}
                >
                  <span className="w-12 shrink-0 text-right font-display tnum text-chalk-dim">
                    {minuteLabel(e)}
                  </span>
                  <span className={`h-1.5 w-1.5 rounded-full ${yours ? "bg-grass" : "bg-rust"}`} />
                  <span className="truncate">
                    <span className="text-chalk">{e.scorer}</span>{" "}
                    <span className="text-chalk-dim">({yours ? "Your XI" : oppName})</span>
                  </span>
                </div>
              );
            })
        )}
      </div>
    </div>
  );
}
