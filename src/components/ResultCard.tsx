import { SeasonResult } from "@/engine";
import { Tracker38 } from "./Tracker38";

const TIER_COPY: Record<string, { title: string; color: string }> = {
  PERFECT: { title: "PERFECT — 38-0", color: "text-[#E8B931]" },
  INVINCIBLE: { title: "INVINCIBLE", color: "text-emerald-300" },
  CHAMPION: { title: "CHAMPION", color: "text-emerald-300" },
  NONE: { title: "Season complete", color: "text-[#F4F6F5]" },
};

export function ResultCard({ result }: { result: SeasonResult }) {
  const tier = TIER_COPY[result.tier];
  const r = result.yourRow;
  return (
    <div className="space-y-4 rounded-2xl bg-[#0B1F17] p-6 ring-1 ring-emerald-900/40">
      <div className={`text-2xl font-extrabold ${tier.color}`}>{tier.title}</div>
      <div className="text-sm text-emerald-200/80">
        {r.won}W · {r.drawn}D · {r.lost}L · {r.points} pts · GD {r.gd >= 0 ? "+" : ""}
        {r.gd}
      </div>
      <Tracker38 results={result.results} youId={result.yourTeamId} />
    </div>
  );
}
