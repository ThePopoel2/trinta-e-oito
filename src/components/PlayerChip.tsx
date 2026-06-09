import { SeedPlayer } from "@/engine";

export function PlayerChip({ player, onClick }: { player: SeedPlayer; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center justify-between gap-3 rounded-lg bg-[#13352a] px-3 py-2 text-left ring-1 ring-emerald-900/50 transition hover:ring-emerald-400"
    >
      <div>
        <div className="text-sm font-semibold text-[#F4F6F5]">{player.name}</div>
        <div className="text-xs text-emerald-300/70">
          {player.position} · {player.nationality}
        </div>
      </div>
      <div className="rounded bg-emerald-500/20 px-2 py-1 text-sm font-bold text-emerald-300">
        {player.rating.ovr}
      </div>
    </button>
  );
}
