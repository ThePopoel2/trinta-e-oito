import { MatchResult } from "@/engine";

export function Tracker38({ results, youId }: { results: MatchResult[]; youId: string }) {
  return (
    <div className="grid grid-cols-[repeat(19,minmax(0,1fr))] gap-1">
      {results.map((r, i) => {
        const youHome = r.homeId === youId;
        const won = (youHome && r.outcome === "home") || (!youHome && r.outcome === "away");
        const draw = r.outcome === "draw";
        const cls = won ? "bg-emerald-500" : draw ? "bg-[#E8B931]" : "bg-[#E5484D]";
        const label = won ? "W" : draw ? "D" : "L";
        return (
          <div
            key={i}
            title={`${r.homeGoals}-${r.awayGoals}`}
            className={`aspect-square rounded-sm ${cls} text-center text-[10px] font-bold text-black/70`}
          >
            {label}
          </div>
        );
      })}
    </div>
  );
}
