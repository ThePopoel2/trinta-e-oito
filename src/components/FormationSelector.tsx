import { FORMATIONS } from "@/engine";

export function FormationSelector({
  value,
  onChange,
  locked,
}: {
  value: string;
  onChange: (name: string) => void;
  locked: boolean;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wider text-chalk-dim">Formation</span>
        {locked && <span className="text-[10px] text-chalk-dim/60">locked after first pick</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {FORMATIONS.map((f) => {
          const active = f.name === value;
          return (
            <button
              key={f.name}
              disabled={locked && !active}
              onClick={() => onChange(f.name)}
              className={`rounded-full px-3 py-1.5 font-display text-sm font-medium tnum transition-colors duration-200 ${
                active
                  ? "bg-grass text-pitch-900"
                  : locked
                  ? "cursor-not-allowed text-chalk-dim/40"
                  : "bg-pitch-700 text-chalk-dim hover:bg-pitch-600 hover:text-chalk"
              }`}
            >
              {f.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
