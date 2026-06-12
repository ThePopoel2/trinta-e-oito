import type { Metadata } from "next";
import Link from "next/link";
import { aggregateStrength } from "@/engine";
import { allClubSeasons, clubSlug, seasonsByLeague } from "@/lib/clubdata";
import { LEAGUE_SLUGS } from "@/lib/leagues";
import { SITE_URL } from "@/lib/site";
import { displayName } from "@/lib/displayName";
import { ovrTextClass } from "@/components/tokens";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  const out: { slug: string; season: string }[] = [];
  const byLeague = seasonsByLeague();
  for (const [slug, league] of Object.entries(LEAGUE_SLUGS)) {
    for (const season of byLeague.get(league) ?? []) out.push({ slug, season });
  }
  return out;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string; season: string }> }): Promise<Metadata> {
  const { slug, season } = await params;
  const league = LEAGUE_SLUGS[slug];
  if (!league) return {};
  return {
    title: `${league} ${season}: every squad, rated`,
    description: `All ${league} ${season} squads with player ratings: final positions, squad strength and the best player of every club. Draft from the ${season} season in 38-0, the free football history game.`,
    alternates: { canonical: `/leagues/${slug}/${season}` },
  };
}

export default async function LeagueSeasonPage({ params }: { params: Promise<{ slug: string; season: string }> }) {
  const { slug, season } = await params;
  const league = LEAGUE_SLUGS[slug];
  if (!league) return null;
  const clubs = allClubSeasons()
    .filter((c) => c.league === league && c.seasonLabel === season)
    .map((cs) => {
      const s = aggregateStrength(cs.players);
      const best = [...cs.players].sort((a, b) => b.rating.ovr - a.rating.ovr)[0];
      return { cs, str: Math.round((s.att + s.def) / 2), best };
    })
    .sort((a, b) => a.cs.finalPosition - b.cs.finalPosition);
  if (clubs.length === 0) return null;

  const seasons = seasonsByLeague().get(league) ?? [];
  const i = seasons.indexOf(season);
  const prev = i > 0 ? seasons[i - 1] : null;
  const next = i >= 0 && i < seasons.length - 1 ? seasons[i + 1] : null;

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "38-0", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: league, item: `${SITE_URL}/leagues/${slug}` },
      { "@type": "ListItem", position: 3, name: season, item: `${SITE_URL}/leagues/${slug}/${season}` },
    ],
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
      <nav className="text-[11px] text-chalk-dim/70">
        <Link href="/" className="hover:text-chalk">38-0</Link>
        <span className="mx-1.5">/</span>
        <Link href={`/leagues/${slug}`} className="hover:text-chalk">{league}</Link>
      </nav>
      <h1 className="mt-2 font-display text-3xl font-bold">
        {league} <span className="text-chalk-dim">{season}</span>
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        All {clubs.length} squads of the {season} {league}, rated. The dice can land on any of them; every
        player is draftable.
      </p>
      <div className="mt-5 flex gap-2">
        <Link
          href={`/draft?season=${season}`}
          className="rounded-full bg-grass px-5 py-2.5 text-sm font-semibold text-pitch-900"
        >
          Draft from {season} only →
        </Link>
      </div>

      <div className="mt-8 overflow-hidden rounded-xl border border-pitch-600/50">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-pitch-850 text-left text-[10px] uppercase tracking-wider text-chalk-dim">
              <th className="px-3 py-2">#</th>
              <th className="py-2">Club</th>
              <th className="py-2 text-center">Rating</th>
              <th className="px-3 py-2 text-right">Best player</th>
            </tr>
          </thead>
          <tbody>
            {clubs.map(({ cs, str, best }) => (
              <tr key={cs.id} className="border-t border-pitch-700/40">
                <td className="px-3 py-1.5 font-display tnum text-chalk-dim">{cs.finalPosition}</td>
                <td className="truncate py-1.5 font-medium">
                  <Link href={`/clubs/${clubSlug(cs.clubName)}`} className="hover:text-grass">
                    {cs.clubName}
                  </Link>
                </td>
                <td className="py-1.5 text-center font-display tnum text-grass">{str}</td>
                <td className="truncate px-3 py-1.5 text-right text-chalk-dim">
                  {displayName(best.name)}{" "}
                  <span className={`font-display tnum ${ovrTextClass(best.rating.ovr)}`}>{best.rating.ovr}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex items-center justify-between text-sm">
        {prev ? (
          <Link href={`/leagues/${slug}/${prev}`} className="text-chalk-dim hover:text-chalk">← {prev}</Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/leagues/${slug}/${next}`} className="text-chalk-dim hover:text-chalk">{next} →</Link>
        ) : (
          <span />
        )}
      </div>

      <p className="mt-8 text-xs text-chalk-dim/60">
        Squad facts from Wikidata/Wikipedia (CC BY-SA). Ratings are original to 38-0; they are opinions, not facts.
      </p>
    </div>
  );
}
