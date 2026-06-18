import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { LEAGUE_SLUGS } from "@/lib/leagues";
import { clubsBySlug, notablePlayers, seasonsByLeague, seasonYears, nations, versusPairs, DECADES } from "@/lib/clubdata";
import { COMPETITORS } from "@/lib/competitors";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority,
  });
  return [
    page("/", 1),
    page("/daily", 0.9),
    page("/puzzle", 0.9),
    page("/liar", 0.9),
    page("/grid", 0.9),
    page("/play", 0.8),
    page("/records", 0.8),
    ...Object.keys(LEAGUE_SLUGS).map((slug) => page(`/leagues/${slug}`, 0.7)),
    ...[...clubsBySlug().keys()].map((slug) => page(`/clubs/${slug}`, 0.6)),
    ...Object.entries(LEAGUE_SLUGS).flatMap(([slug, league]) =>
      (seasonsByLeague().get(league) ?? []).map((season) => page(`/leagues/${slug}/${season}`, 0.5))
    ),
    ...[...notablePlayers().keys()].map((slug) => page(`/players/${slug}`, 0.5)),
    page("/best-xi", 0.7),
    page("/nations", 0.6),
    page("/versus", 0.7),
    page("/methodology", 0.6),
    page("/open-data", 0.6),
    page("/alternatives", 0.7),
    ...COMPETITORS.map((c) => page(`/alternatives/${c.slug}`, 0.7)),
    ...seasonYears().map((y) => page(`/best-xi/${y}`, 0.6)),
    ...DECADES.map((d) => page(`/team-of-the-decade/${d}s`, 0.7)),
    ...[...nations().values()].map((v) => page(`/nations/${v.slug}`, 0.5)),
    ...versusPairs().map(({ pair }) => page(`/versus/${pair}`, 0.6)),
    page("/friends", 0.7),
    page("/your-club", 0.7),
    page("/weekly", 0.6),
    page("/cup", 0.6),
    page("/gauntlet", 0.6),
    page("/career", 0.5),
    page("/duel", 0.5),
    page("/album", 0.5),
    page("/supporter", 0.4),
    page("/about", 0.4),
  ];
}
