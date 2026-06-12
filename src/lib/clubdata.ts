/** Server-side club index for the SEO surface (build-time only). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ClubSeason } from "@/engine";
import { fold } from "@/lib/fold";
import { displayName } from "@/lib/displayName";

let cache: ClubSeason[] | null = null;

export function allClubSeasons(): ClubSeason[] {
  cache ??= JSON.parse(readFileSync(join(process.cwd(), "public", "clubs.json"), "utf8")) as ClubSeason[];
  return cache;
}

export function clubSlug(name: string): string {
  return fold(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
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
