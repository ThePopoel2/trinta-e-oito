/** Server-side club index for the SEO surface (build-time only). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ClubSeason } from "@/engine";
import { fold } from "@/lib/fold";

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
