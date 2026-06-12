import { SeedPlayer } from "@/engine";
import { flagOf } from "@/lib/flags";
import { displayName } from "@/lib/displayName";
import { ovrRingClass, ovrTextClass } from "./tokens";

export function PlayerChip({ player, onClick }: { player: SeedPlayer; onClick?: () => void }) {
  const flag = flagOf(player.nationality);
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center justify-between gap-3 rounded-xl border border-pitch-600/70 bg-pitch-800 px-3.5 py-2.5 text-left transition-colors duration-200 hover:border-grass/70 hover:bg-pitch-700"
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-chalk">{displayName(player.name)}</span>
        <span className="block truncate text-xs text-chalk-dim">
          {player.role ?? player.position} · {flag && <span className="mr-1">{flag}</span>}
          {player.nationality}
        </span>
      </span>
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg font-display text-sm font-bold tnum ring-1 ${ovrRingClass(
          player.rating.ovr
        )} ${ovrTextClass(player.rating.ovr)}`}
      >
        {player.rating.ovr}
      </span>
    </button>
  );
}
