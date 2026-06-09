import { StandingRow } from "@/engine";

export function LeagueTable({ standings, youId }: { standings: StandingRow[]; youId: string }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-emerald-400/60">
        <tr className="text-left">
          <th className="py-1">#</th>
          <th>Team</th>
          <th>P</th>
          <th>W</th>
          <th>D</th>
          <th>L</th>
          <th>GD</th>
          <th>Pts</th>
        </tr>
      </thead>
      <tbody>
        {standings.map((row, i) => (
          <tr key={row.teamId} className={row.teamId === youId ? "bg-emerald-600/20 font-semibold" : ""}>
            <td className="py-1">{i + 1}</td>
            <td>{row.teamName}</td>
            <td>{row.played}</td>
            <td>{row.won}</td>
            <td>{row.drawn}</td>
            <td>{row.lost}</td>
            <td>{row.gd}</td>
            <td>{row.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
