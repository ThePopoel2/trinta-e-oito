import { DraftPick, chemistry, teamStrengthFromDraft } from "@/engine";

function Bar({ label, value, tone }: { label: string; value: number; tone: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[11px] uppercase tracking-wider text-chalk-dim">{label}</span>
        <span className="font-display text-sm font-bold tnum text-chalk">{Math.round(pct)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-pitch-700">
        <div
          className={`h-full rounded-full ${tone} transition-[width] duration-500 ease-out`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function Meters({ picks }: { picks: DraftPick[] }) {
  const strength = picks.length ? teamStrengthFromDraft(picks) : { att: 0, def: 0 };
  const chem = Math.round(chemistry(picks) * 100);

  return (
    <div className="grid grid-cols-3 gap-4">
      <Bar label="Attack" value={strength.att} tone="bg-grass" />
      <Bar label="Defence" value={strength.def} tone="bg-grass-deep" />
      <Bar label="Chemistry" value={chem} tone="bg-gold" />
    </div>
  );
}
