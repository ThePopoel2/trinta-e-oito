import { SeedPlayer } from "@/engine";
import { flagOf } from "@/lib/flags";
import { displayName } from "@/lib/displayName";
import { ovrTextClass } from "./tokens";

export function PlayerChip({ player, onClick }: { player: SeedPlayer; onClick?: () => void }) {
  const flag = flagOf(player.nationality);
  return (
    <button
      onClick={onClick}
      className="group grid min-h-14 w-full grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-pitch-600/60 py-2 text-left transition-colors duration-200 hover:bg-pitch-800/60"
    >
      <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-chalk-dim">{player.role ?? player.position}</span>
      <span className="min-w-0">
        <span className="block truncate text-base font-semibold text-chalk">{displayName(player.name)}</span>
        <span className="block truncate text-xs text-chalk-dim">
          {flag && <span className="mr-1">{flag}</span>}
          {player.nationality}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <span className={`font-poster text-2xl leading-none tnum ${ovrTextClass(player.rating.ovr)}`}>{player.rating.ovr}</span>
        <span className="inline-block rounded-full border border-grass/50 px-3.5 py-1.5 text-xs font-bold text-chalk transition-colors group-hover:bg-grass group-hover:text-pitch-900">
          Sign
        </span>
      </span>
    </button>
  );
}
