import { DraftState, Formation, Position } from "@/engine";
import { flagOf } from "@/lib/flags";
import { displayName } from "@/lib/displayName";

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
    <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-2xl border border-pitch-600/70 bg-[radial-gradient(120%_75%_at_50%_0%,oklch(0.25_0.022_165),oklch(0.17_0.015_165))] lg:max-w-md">
      {/* floodlight spill + mowed stripes */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(60%_100%_at_50%_0%,oklch(0.83_0.15_80/0.1),transparent_75%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0,transparent_32px,oklch(0.96_0.01_95/0.025)_32px,oklch(0.96_0.01_95/0.025)_64px)]" />
      {/* pitch markings */}
      <div className="pointer-events-none absolute inset-3 rounded-md border border-chalk/12" />
      <div className="pointer-events-none absolute left-3 right-3 top-1/2 h-px -translate-y-1/2 bg-chalk/12" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-chalk/12" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chalk/20" />
      <div className="pointer-events-none absolute left-1/2 top-3 h-14 w-32 -translate-x-1/2 rounded-b-md border border-t-0 border-chalk/12" />
      <div className="pointer-events-none absolute bottom-3 left-1/2 h-14 w-32 -translate-x-1/2 rounded-t-md border border-b-0 border-chalk/12" />

      {slots.map(({ slotId, role, x, y }) => {
        const pick = draft.picks.find((p) => p.slotId === slotId);
        return (
          <div
            key={slotId}
            className="absolute flex w-[4.25rem] -translate-x-1/2 sm:w-[5.5rem] -translate-y-1/2 flex-col items-center text-center"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            {pick ? (
              <div className="pop flex flex-col items-center">
                <span
                  className={`grid h-10 w-10 place-items-center rounded-full font-poster text-xl leading-none tnum shadow-[0_6px_18px_oklch(0.08_0.01_165/0.6)] ${
                    pick.player.rating.ovr >= 90 ? "bg-gold text-pitch-900" : "bg-chalk text-pitch-900"
                  }`}
                >
                  {pick.player.rating.ovr}
                </span>
                <span className="mt-1 flex max-w-full items-center gap-1 text-[11px] font-semibold leading-tight text-chalk">
                  {flagOf(pick.player.nationality) && (
                    <span className="text-[10px] leading-none">{flagOf(pick.player.nationality)}</span>
                  )}
                  <span className="truncate">{displayName(pick.player.name).split(" ").slice(-1)[0]}</span>
                </span>
                <span className="hidden max-w-full truncate text-[9px] text-chalk-dim sm:block">
                  {pick.clubName} {pick.era}s
                </span>
              </div>
            ) : (
              <div className="grid h-10 w-10 place-items-center rounded-full border-[1.5px] border-dashed border-grass/70 bg-grass/[0.06] text-[9px] font-bold uppercase tracking-wide text-grass">
                {role}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
