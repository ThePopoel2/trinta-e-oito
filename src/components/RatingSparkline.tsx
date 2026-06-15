/** Pure-SVG career rating arc (server-rendered, no client JS). Shows a player's
 * OVR season by season, so the rise, peak, and decline read at a glance. */
export function RatingSparkline({ points }: { points: { season: string; ovr: number }[] }) {
  if (points.length < 3) return null;

  const W = 640;
  const H = 120;
  const padX = 14;
  const padY = 16;
  const ovrs = points.map((p) => p.ovr);
  const lo = Math.min(...ovrs) - 2;
  const hi = Math.max(...ovrs) + 2;
  const span = Math.max(1, hi - lo);
  const x = (i: number) => padX + (i / (points.length - 1)) * (W - 2 * padX);
  const y = (v: number) => padY + (1 - (v - lo) / span) * (H - 2 * padY);

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.ovr).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${H - padY} L${x(0).toFixed(1)},${H - padY} Z`;
  const peak = points.reduce((a, b) => (b.ovr >= a.ovr ? b : a));
  const peakI = points.indexOf(peak);

  return (
    <figure className="mt-3 overflow-hidden rounded-xl border border-pitch-600/50 bg-pitch-850 p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Career rating by season">
        <defs>
          <linearGradient id="rsfill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.74 0.17 162)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="oklch(0.74 0.17 162)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#rsfill)" />
        <path d={line} fill="none" stroke="oklch(0.74 0.17 162)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle key={p.season + i} cx={x(i)} cy={y(p.ovr)} r={i === peakI ? 4 : 2.5} fill={i === peakI ? "oklch(0.83 0.135 88)" : "oklch(0.74 0.17 162)"} />
        ))}
        <text x={x(peakI)} y={y(peak.ovr) - 8} textAnchor="middle" fill="oklch(0.83 0.135 88)" fontSize="15" fontWeight="700" fontFamily="system-ui">
          {peak.ovr}
        </text>
      </svg>
      <figcaption className="mt-1 flex justify-between text-[10px] text-chalk-dim/70">
        <span>{points[0].season}</span>
        <span>career rating · peak {peak.ovr}</span>
        <span>{points[points.length - 1].season}</span>
      </figcaption>
    </figure>
  );
}
