import { aggregateStrength, ClubSeason, OpponentTeam, Position, TeamStrength } from "@/engine";
import { REAL_CLUB_SEASONS } from "./realClubs";

const LETTER_POS: Record<string, Position> = { G: "GK", D: "DEF", M: "MID", F: "FWD" };

/** Decode the pipeline's compact position profile (ps: "FM", r: "ST/RW"). */
function decodePositions(clubSeasons: ClubSeason[]): ClubSeason[] {
  for (const cs of clubSeasons) {
    for (const p of cs.players as (ClubSeason["players"][number] & { ps?: string; r?: string })[]) {
      if (p.ps) p.positions = [...p.ps].map((c) => LETTER_POS[c]).filter(Boolean);
      if (p.r) p.role = p.r;
    }
  }
  return clubSeasons;
}

const foldName = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Curated squads are hand-set to one position; inherit each player's real
 * multi-line profile from the open data by (accent-folded) name match. */
function enrichCurated(curated: ClubSeason[], generated: ClubSeason[]): void {
  const profile = new Map<string, { positions: Position[]; role?: string }>();
  for (const cs of generated) {
    for (const p of cs.players) {
      if (!p.positions || p.positions.length < 2) continue;
      const k = foldName(p.name);
      if (!profile.has(k)) profile.set(k, { positions: p.positions, role: p.role });
    }
  }
  for (const cs of curated) {
    for (const p of cs.players) {
      if (p.positions) continue;
      const prof = profile.get(foldName(p.name));
      // keep the hand-set season position primary; add his other real lines
      if (prof && prof.positions.includes(p.position)) {
        p.positions = [p.position, ...prof.positions.filter((x) => x !== p.position)];
        p.role = prof.role;
      }
    }
  }
}

// Dedupe key tolerant to club-name variants ("Inter Milan" vs "Internazionale").
const ALIAS: Record<string, string> = { intermilan: "internazionale", fcbarcelona: "barcelona" };
function key(name: string, season: string): string {
  const n = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${ALIAS[n] ?? n}|${season}`;
}

function bandFor(s: TeamStrength): OpponentTeam["difficultyBand"] {
  const avg = (s.att + s.def) / 2;
  if (avg >= 84) return "titan";
  if (avg >= 79) return "strong";
  if (avg >= 73) return "mid";
  return "weak";
}

export function buildOpponentBank(clubSeasons: ClubSeason[]): OpponentTeam[] {
  return clubSeasons.map((cs) => ({
    id: cs.id,
    name: `${cs.clubName} ${cs.seasonLabel}`,
    strength: aggregateStrength(cs.players),
    difficultyBand: bandFor(aggregateStrength(cs.players)),
  }));
}

export interface ClubData {
  clubSeasons: ClubSeason[];
  opponentBank: OpponentTeam[];
}

/** Curated-only data, bundled and available synchronously for instant first paint. */
export const CURATED_ONLY: ClubData = {
  clubSeasons: REAL_CLUB_SEASONS,
  opponentBank: buildOpponentBank(REAL_CLUB_SEASONS),
};

let cache: ClubData | null = null;

/**
 * Load the full dataset: curated (bundled) + open-data (fetched from the static
 * /clubs.json asset, so the ~9MB never bloats the JS bundle). Curated wins conflicts.
 */
export async function loadClubData(): Promise<ClubData> {
  if (cache) return cache;
  let generated: ClubSeason[] = [];
  try {
    const res = await fetch("/clubs.json");
    if (res.ok) generated = decodePositions((await res.json()) as ClubSeason[]);
  } catch {
    /* asset missing / offline: fall back to curated only */
  }
  enrichCurated(REAL_CLUB_SEASONS, generated);
  const curatedKeys = new Set(REAL_CLUB_SEASONS.map((c) => key(c.clubName, c.seasonLabel)));
  const clubSeasons = [
    ...REAL_CLUB_SEASONS,
    ...generated.filter((g) => !curatedKeys.has(key(g.clubName, g.seasonLabel))),
  ];
  cache = { clubSeasons, opponentBank: buildOpponentBank(clubSeasons) };
  return cache;
}
