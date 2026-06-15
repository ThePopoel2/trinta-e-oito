/** Server-side club index for the SEO surface (build-time only). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ClubSeason } from "@/engine";
import { displayName } from "@/lib/displayName";
import { clubSlug } from "@/lib/slug";

export { clubSlug };

let cache: ClubSeason[] | null = null;

export function allClubSeasons(): ClubSeason[] {
  cache ??= JSON.parse(readFileSync(join(process.cwd(), "public", "clubs.json"), "utf8")) as ClubSeason[];
  return cache;
}

let grouped: Map<string, ClubSeason[]> | null = null;

/** All club-seasons grouped by club slug, seasons sorted chronologically. */
export function clubsBySlug(): Map<string, ClubSeason[]> {
  if (grouped) return grouped;
  grouped = new Map();
  for (const cs of allClubSeasons()) {
    const slug = clubSlug(cs.clubName);
    if (!slug) continue;
    const list = grouped.get(slug);
    if (list) list.push(cs);
    else grouped.set(slug, [cs]);
  }
  for (const list of grouped.values()) list.sort((a, b) => a.seasonLabel.localeCompare(b.seasonLabel));
  return grouped;
}

export interface CareerStint {
  cs: ClubSeason;
  ovr: number;
  role: string;
  display: string; // best (accented) spelling seen
}

let players: Map<string, CareerStint[]> | null = null;

/** Careers keyed by folded player slug (homonyms merge, same as the in-app record book). */
export function playersBySlug(): Map<string, CareerStint[]> {
  if (players) return players;
  players = new Map();
  for (const cs of allClubSeasons()) {
    for (const p of cs.players) {
      const slug = clubSlug(p.name);
      if (!slug) continue;
      const stint: CareerStint = { cs, ovr: p.rating.ovr, role: p.role ?? p.position, display: p.name };
      const list = players.get(slug);
      if (list) list.push(stint);
      else players.set(slug, [stint]);
    }
  }
  for (const list of players.values()) {
    list.sort((a, b) => a.cs.seasonLabel.localeCompare(b.cs.seasonLabel));
    const accented = list.map((s) => s.display).sort((a, b) => b.normalize("NFD").length - a.normalize("NFD").length)[0];
    for (const s of list) s.display = displayName(accented);
  }
  return players;
}

/** Players notable enough for an indexable career page. */
export const PLAYER_PAGE_MIN_SEASONS = 8;

export function notablePlayers(): Map<string, CareerStint[]> {
  const out = new Map<string, CareerStint[]>();
  for (const [slug, list] of playersBySlug()) {
    if (list.length >= PLAYER_PAGE_MIN_SEASONS) out.set(slug, list);
  }
  return out;
}

/** Calendar years with data (a season belongs to its starting year). */
export function seasonYears(): number[] {
  const ys = new Set<number>();
  for (const cs of allClubSeasons()) {
    const y = Number(cs.seasonLabel.slice(0, 4));
    if (y >= 1980 && y <= 2100) ys.add(y);
  }
  return [...ys].sort();
}

export interface XIEntry {
  name: string;
  slug: string;
  ovr: number;
  club: string;
  season: string;
  role: string;
  position: string;
}

export const DECADES = [1990, 2000, 2010, 2020];

/** The highest-rated XI (4-3-3) across a whole decade — each player's single
 * best season within the decade, then the strongest eleven. */
export function bestXIOfDecade(decade: number): XIEntry[] {
  const pool = new Map<string, XIEntry>();
  for (const cs of allClubSeasons()) {
    const y = Number(cs.seasonLabel.slice(0, 4));
    if (y < decade || y > decade + 9) continue;
    for (const p of cs.players) {
      const slug = clubSlug(p.name);
      const prev = pool.get(slug);
      if (!prev || p.rating.ovr > prev.ovr) {
        pool.set(slug, {
          name: displayName(p.name),
          slug,
          ovr: p.rating.ovr,
          club: cs.clubName,
          season: cs.seasonLabel,
          role: p.role ?? p.position,
          position: p.position,
        });
      }
    }
  }
  const all = [...pool.values()].sort((a, b) => b.ovr - a.ovr);
  const take = (pos: string, n: number) => all.filter((e) => e.position === pos).slice(0, n);
  return [...take("GK", 1), ...take("DEF", 4), ...take("MID", 3), ...take("FWD", 3)];
}

/** The highest-rated XI (4-3-3) across all leagues for one starting year. */
export function bestXIOfYear(year: number): XIEntry[] {
  const pool = new Map<string, XIEntry>();
  for (const cs of allClubSeasons()) {
    if (Number(cs.seasonLabel.slice(0, 4)) !== year) continue;
    for (const p of cs.players) {
      const slug = clubSlug(p.name);
      const prev = pool.get(slug);
      if (!prev || p.rating.ovr > prev.ovr) {
        pool.set(slug, {
          name: displayName(p.name),
          slug,
          ovr: p.rating.ovr,
          club: cs.clubName,
          season: cs.seasonLabel,
          role: p.role ?? p.position,
          position: p.position,
        });
      }
    }
  }
  const all = [...pool.values()].sort((a, b) => b.ovr - a.ovr);
  const take = (pos: string, n: number) => all.filter((e) => e.position === pos).slice(0, n);
  return [...take("GK", 1), ...take("DEF", 4), ...take("MID", 3), ...take("FWD", 3)];
}

/** Nations with a meaningful presence (>= 25 players), with their top players. */
export function nations(): Map<string, { slug: string; players: XIEntry[] }> {
  const byNation = new Map<string, Map<string, XIEntry>>();
  for (const cs of allClubSeasons()) {
    for (const p of cs.players) {
      if (!p.nationality || p.nationality === "—") continue;
      if (!byNation.has(p.nationality)) byNation.set(p.nationality, new Map());
      const pool = byNation.get(p.nationality)!;
      const slug = clubSlug(p.name);
      const prev = pool.get(slug);
      if (!prev || p.rating.ovr > prev.ovr) {
        pool.set(slug, {
          name: displayName(p.name),
          slug,
          ovr: p.rating.ovr,
          club: cs.clubName,
          season: cs.seasonLabel,
          role: p.role ?? p.position,
          position: p.position,
        });
      }
    }
  }
  const out = new Map<string, { slug: string; players: XIEntry[] }>();
  for (const [nation, pool] of byNation) {
    if (pool.size < 25) continue;
    out.set(nation, {
      slug: clubSlug(nation),
      players: [...pool.values()].sort((a, b) => b.ovr - a.ovr),
    });
  }
  return out;
}

/** Curated career head-to-heads; pairs missing from the data are dropped. */
const VERSUS_NAMES: [string, string][] = [
  ["Lionel Messi", "Cristiano Ronaldo"],
  ["Steven Gerrard", "Frank Lampard"],
  ["Xavi Hernández", "Andrés Iniesta"],
  ["Gianluigi Buffon", "Iker Casillas"],
  ["Paolo Maldini", "Alessandro Nesta"],
  ["Francesco Totti", "Alessandro Del Piero"],
  ["Kaká", "Ronaldinho"],
  ["Zinedine Zidane", "Luís Figo"],
  ["Thierry Henry", "Ruud van Nistelrooy"],
  ["Luka Modrić", "Toni Kroos"],
  ["Robert Lewandowski", "Erling Haaland"],
  ["Kylian Mbappé", "Neymar"],
  ["Andrea Pirlo", "Xabi Alonso"],
  ["Wayne Rooney", "Sergio Agüero"],
];

export function versusPairs(): { pair: string; a: string; b: string }[] {
  const players = playersBySlug();
  const out: { pair: string; a: string; b: string }[] = [];
  for (const [na, nb] of VERSUS_NAMES) {
    const a = clubSlug(na);
    const b = clubSlug(nb);
    if (players.has(a) && players.has(b)) out.push({ pair: `${a}-vs-${b}`, a, b });
  }
  return out;
}

/** League-season pairs ("Premier League" -> ["1990-91", ...]). */
export function seasonsByLeague(): Map<string, string[]> {
  const m = new Map<string, Set<string>>();
  for (const cs of allClubSeasons()) {
    if (!cs.league) continue;
    if (!m.has(cs.league)) m.set(cs.league, new Set());
    m.get(cs.league)!.add(cs.seasonLabel);
  }
  return new Map([...m.entries()].map(([k, v]) => [k, [...v].sort()]));
}
