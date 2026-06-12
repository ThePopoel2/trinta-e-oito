"use client";
import { Formation, FORMATIONS, Position } from "@/engine";
import { useDraftStore } from "@/state/draftStore";

const LINE_Y: Record<Position, number> = { GK: 88, DEF: 68, MID: 44, FWD: 18 };
const ORDER: Position[] = ["GK", "DEF", "MID", "FWD"];

function Preview({ f, active }: { f: Formation; active: boolean }) {
  const dots: { x: number; y: number; cat: Position }[] = [];
  for (const cat of ORDER) {
    const slots = f.slots.filter((s) => s.category === cat);
    slots.forEach((_, i) => dots.push({ x: ((i + 1) / (slots.length + 1)) * 100, y: LINE_Y[cat], cat }));
  }
  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-lg border bg-[linear-gradient(170deg,oklch(0.21_0.03_162),oklch(0.165_0.022_162))] ${
        active ? "border-grass/70" : "border-pitch-600/50"
      }`}
    >
      <div className="pointer-events-none absolute inset-1.5 rounded border border-grass/10" />
      {dots.map((d, i) => (
        <span
          key={i}
          className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${
            d.cat === "GK" ? "bg-gold/80" : active ? "bg-grass" : "bg-chalk-dim/70"
          }`}
          style={{ left: `${d.x}%`, top: `${d.y}%` }}
        />
      ))}
    </div>
  );
}

/** Pre-draft step: pick your shape before the first roll. */
export function FormationPicker() {
  const { formationName, setFormation, confirmFormation } = useDraftStore();

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-grass text-pitch-900">
        <span>Step 1 · Formation</span>
      </p>
      <h2 className="mt-3 font-display text-2xl font-bold">Pick your shape</h2>
      <p className="mt-1 text-sm text-chalk-dim">
        It decides which positions you draft for. Locked once your first player signs.
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {FORMATIONS.map((f) => {
          const active = f.name === formationName;
          return (
            <button key={f.name} onClick={() => setFormation(f.name)} className="group text-left">
              <Preview f={f} active={active} />
              <div
                className={`mt-1.5 text-center font-display text-sm font-semibold tnum ${
                  active ? "text-grass" : "text-chalk-dim group-hover:text-chalk"
                }`}
              >
                {f.name}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-7 text-center">
        <button
          onClick={() => confirmFormation(true)}
          className="rounded-full bg-grass px-8 py-3 font-semibold text-pitch-900 transition-transform duration-200 hover:scale-[1.03]"
        >
          Play {formationName} →
        </button>
      </div>
    </div>
  );
}
