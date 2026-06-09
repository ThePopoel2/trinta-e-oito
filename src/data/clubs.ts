import { aggregateStrength, ClubSeason, OpponentTeam, TeamStrength } from "@/engine";
import { REAL_CLUB_SEASONS } from "./realClubs";
import generatedRaw from "./generated.json";

const generated = generatedRaw as unknown as ClubSeason[];

// Dedupe key tolerant to club-name variants (e.g. "Inter Milan" vs "Internazionale").
const ALIAS: Record<string, string> = {
  intermilan: "internazionale",
  fcbarcelona: "barcelona",
  parissaintgermain: "parissaintgermain",
};
function key(name: string, season: string): string {
  const n = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${ALIAS[n] ?? n}|${season}`;
}

const curatedKeys = new Set(REAL_CLUB_SEASONS.map((c) => key(c.clubName, c.seasonLabel)));

/** Curated (hand-tuned) club-seasons take precedence; open-data fills the rest. */
export const ALL_CLUB_SEASONS: ClubSeason[] = [
  ...REAL_CLUB_SEASONS,
  ...generated.filter((g) => !curatedKeys.has(key(g.clubName, g.seasonLabel))),
];

function bandFor(s: TeamStrength): OpponentTeam["difficultyBand"] {
  const avg = (s.att + s.def) / 2;
  if (avg >= 84) return "titan";
  if (avg >= 79) return "strong";
  if (avg >= 73) return "mid";
  return "weak";
}

export const ALL_OPPONENT_BANK: OpponentTeam[] = ALL_CLUB_SEASONS.map((cs) => {
  const strength = aggregateStrength(cs.players);
  return {
    id: cs.id,
    name: `${cs.clubName} ${cs.seasonLabel}`,
    strength,
    difficultyBand: bandFor(strength),
  };
});
