import { DraftState } from "@/engine";

export function FormationBoard({ draft }: { draft: DraftState }) {
  const lines: Array<["FWD" | "MID" | "DEF" | "GK", string]> = [
    ["FWD", "Forwards"],
    ["MID", "Midfield"],
    ["DEF", "Defence"],
    ["GK", "Goalkeeper"],
  ];
  return (
    <div className="space-y-3 rounded-xl bg-[#0B1F17] p-4 ring-1 ring-emerald-900/40">
      {lines.map(([cat, label]) => {
        const slots = draft.formation.slots.filter((s) => s.category === cat);
        return (
          <div key={cat}>
            <div className="mb-1 text-xs uppercase tracking-wide text-emerald-400/60">{label}</div>
            <div className="flex flex-wrap gap-2">
              {slots.map((slot) => {
                const pick = draft.picks.find((p) => p.slotId === slot.id);
                return (
                  <div
                    key={slot.id}
                    className={`min-w-28 rounded-lg px-3 py-2 text-center text-sm ring-1 ${
                      pick
                        ? "bg-emerald-600/20 ring-emerald-400/60"
                        : "bg-black/20 text-emerald-200/40 ring-emerald-900/40"
                    }`}
                  >
                    {pick ? (
                      <>
                        <div className="font-semibold text-[#F4F6F5]">{pick.player.name}</div>
                        <div className="text-xs text-emerald-300/70">
                          {pick.clubName} {String(pick.era)}s
                        </div>
                      </>
                    ) : (
                      slot.id
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
