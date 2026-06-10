import { StandingRow } from "@/engine";

export function LeagueTable({ standings, youId }: { standings: StandingRow[]; youId: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-pitch-600/60">
      <table className="w-full text-sm tnum">
        <thead className="bg-pitch-800 text-[11px] uppercase tracking-wider text-chalk-dim">
          <tr>
            <th className="py-2 pl-3 text-left font-medium">#</th>
            <th className="py-2 text-left font-medium">Team</th>
            <th className="px-1.5 text-right font-medium">Pl</th>
            <th className="px-1.5 text-right font-medium">W</th>
            <th className="px-1.5 text-right font-medium">D</th>
            <th className="px-1.5 text-right font-medium">L</th>
            <th className="px-1.5 text-right font-medium">GD</th>
            <th className="py-2 pr-3 text-right font-medium">Pts</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((row, i) => {
            const you = row.teamId === youId;
            return (
              <tr
                key={row.teamId}
                className={`border-t border-pitch-700/60 transition-colors duration-200 ${
                  you ? "bg-grass/10" : "hover:bg-pitch-800/60"
                }`}
              >
                <td className={`py-1.5 pl-3 ${i === 0 ? "font-semibold text-gold" : "text-chalk-dim"}`}>
                  {i === 0 ? "★ 1" : i + 1}
                </td>
                <td className={`py-1.5 pr-2 ${you ? "font-semibold text-chalk" : "text-chalk-dim"}`}>
                  <span className="truncate">{row.teamName}</span>
                </td>
                <td className="px-1.5 text-right text-chalk-dim">{row.played}</td>
                <td className="px-1.5 text-right text-chalk">{row.won}</td>
                <td className="px-1.5 text-right text-chalk">{row.drawn}</td>
                <td className="px-1.5 text-right text-chalk">{row.lost}</td>
                <td className="px-1.5 text-right text-chalk-dim">
                  {row.gd > 0 ? `+${row.gd}` : row.gd}
                </td>
                <td className="py-1.5 pr-3 text-right font-display font-bold">{row.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
