export type TrackerCell = { r: "W" | "D" | "L" | null; title?: string };

export function Tracker38({ cells }: { cells: TrackerCell[] }) {
  // newest revealed cell animates immediately; bulk fills cascade toward it
  const last = cells.reduce((m, c, i) => (c.r ? i : m), -1);
  return (
    <div className="grid grid-cols-[repeat(19,minmax(0,1fr))] gap-1">
      {cells.map((c, i) => {
        const base = "grid aspect-square place-items-center rounded-[3px] text-[10px] font-bold tnum";
        if (c.r === null) {
          return <div key={i} className={`${base} border border-pitch-600/50`} />;
        }
        const tone =
          c.r === "W"
            ? "bg-grass text-pitch-900"
            : c.r === "D"
            ? "bg-amber text-pitch-900"
            : "bg-rust text-chalk";
        return (
          <div
            key={i}
            title={c.title}
            className={`${base} ${tone} pop`}
            style={i === last ? undefined : { animationDelay: `${i * 12}ms` }}
          >
            {c.r}
          </div>
        );
      })}
    </div>
  );
}
