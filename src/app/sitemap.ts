import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { LEAGUE_SLUGS } from "@/lib/leagues";
import { clubsBySlug } from "@/lib/clubdata";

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
    page("/play", 0.8),
    page("/records", 0.8),
    ...Object.keys(LEAGUE_SLUGS).map((slug) => page(`/leagues/${slug}`, 0.7)),
    ...[...clubsBySlug().keys()].map((slug) => page(`/clubs/${slug}`, 0.6)),
    page("/friends", 0.7),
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
