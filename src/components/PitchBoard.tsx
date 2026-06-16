import { DraftState, Formation, Position } from "@/engine";
import { flagOf } from "@/lib/flags";
import { displayName } from "@/lib/displayName";
import { ovrTextClass } from "./tokens";

const LINE_Y: Record<Position, number> = { GK: 90, DEF: 70, MID: 46, FWD: 21 };
const LINE_ORDER: Position[] = ["GK", "DEF", "MID", "FWD"];

function positions(formation: Formation) {
  const out: { slotId: string; role: string; x: number; y: number }[] = [];
  for (const cat of LINE_ORDER) {
    const slots = formation.slots.filter((s) => s.category === cat);
    slots.forEach((s, i) => {
      out.push({ slotId: s.id, role: s.role, x: ((i + 1) / (slots.length + 1)) * 100, y: LINE_Y[cat] });
    });
  }
  return out;
}

export function PitchBoard({ draft }: { draft: DraftState }) {
  const slots = positions(draft.formation);

  return (
    <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-2xl border border-pitch-600/70 bg-[linear-gradient(170deg,oklch(0.215_0.032_162),oklch(0.165_0.022_162))] lg:max-w-md">
      {/* mowed stripes */}
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0,transparent_32px,oklch(0.6_0.1_162/0.05)_32px,oklch(0.6_0.1_162/0.05)_64px)]" />
      {/* pitch markings */}
      <div className="pointer-events-none absolute inset-3 rounded-lg border border-grass/15" />
      <div className="pointer-events-none absolute left-3 right-3 top-1/2 h-px -translate-y-1/2 bg-grass/15" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-grass/15" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-grass/25" />
      <div className="pointer-events-none absolute left-1/2 top-3 h-14 w-32 -translate-x-1/2 rounded-b-md border border-t-0 border-grass/15" />
      <div className="pointer-events-none absolute bottom-3 left-1/2 h-14 w-32 -translate-x-1/2 rounded-t-md border border-b-0 border-grass/15" />
      <div className="pointer-events-none absolute left-1/2 top-12 h-1 w-1 -translate-x-1/2 rounded-full bg-grass/25" />
      <div className="pointer-events-none absolute bottom-12 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-grass/25" />

      {slots.map(({ slotId, role, x, y }) => {
        const pick = draft.picks.find((p) => p.slotId === slotId);
        return (
          <div
            key={slotId}
            className="absolute flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            {pick ? (
              <div className="pop w-full rounded-lg border border-grass/40 bg-pitch-800/95 px-1.5 py-1 shadow-[0_2px_12px_oklch(0.1_0.02_162/0.5)]">
                <div className="flex items-center justify-center gap-1">
                  {flagOf(pick.player.nationality) && (
                    <span className="text-[10px] leading-none">{flagOf(pick.player.nationality)}</span>
                  )}
                  <span className="truncate text-[11px] font-semibold leading-tight text-chalk">
                    {displayName(pick.player.name).split(" ").slice(-1)[0]}
                  </span>
                  <span className={`font-display text-[11px] font-bold tnum ${ovrTextClass(pick.player.rating.ovr)}`}>
                    {pick.player.rating.ovr}
                  </span>
                </div>
                <div className="truncate text-[9px] text-chalk-dim">
                  {pick.clubName} {pick.era}s
                </div>
              </div>
            ) : (
              <div className="grid h-9 w-9 place-items-center rounded-full border border-dashed border-grass/40 bg-grass/[0.06] text-[9px] font-bold uppercase tracking-wide text-chalk-dim transition-colors duration-200">
                {role}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
