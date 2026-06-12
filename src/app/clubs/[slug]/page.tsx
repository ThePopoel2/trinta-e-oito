import type { Metadata } from "next";
import Link from "next/link";
import { aggregateStrength } from "@/engine";
import { clubsBySlug } from "@/lib/clubdata";
import { LEAGUE_SLUGS } from "@/lib/leagues";
import { SITE_URL } from "@/lib/site";
import { displayName } from "@/lib/displayName";
import { ovrTextClass } from "@/components/tokens";

export const dynamic = "force-static";

export function generateStaticParams() {
  return [...clubsBySlug().keys()].map((slug) => ({ slug }));
}

function leagueHref(league: string | undefined): string | null {
  if (!league) return null;
  const entry = Object.entries(LEAGUE_SLUGS).find(([, name]) => name === league);
  return entry ? `/leagues/${entry[0]}` : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const seasons = clubsBySlug().get(slug);
  if (!seasons) return {};
  const name = seasons[seasons.length - 1].clubName;
  const first = seasons[0].seasonLabel;
  const last = seasons[seasons.length - 1].seasonLabel;
  return {
    title: `${name} squads ${first}–${last}: every season, every player`,
    description: `${name} historic squad lists: ${seasons.length} seasons with player ratings, best XI and season-by-season finishes (${first} to ${last}). Draft ${name} legends in 38-0, the free football history game.`,
    alternates: { canonical: `/clubs/${slug}` },
  };
}

export default async function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const seasons = clubsBySlug().get(slug);
  if (!seasons) return null;
  const name = seasons[seasons.length - 1].clubName;

  const rows = seasons.map((cs) => {
    const s = aggregateStrength(cs.players);
    const best = [...cs.players].sort((a, b) => b.rating.ovr - a.rating.ovr)[0];
    return { cs, str: Math.round((s.att + s.def) / 2), best };
  });
  const bestFinish = rows.reduce((a, b) => (b.cs.finalPosition < a.cs.finalPosition ? b : a));
  const strongest = rows.reduce((a, b) => (b.str > a.str ? b : a));

  const peak = new Map<string, { ovr: number; season: string }>();
  for (const cs of seasons) {
    for (const p of cs.players) {
      const e = peak.get(p.name);
      if (!e || p.rating.ovr > e.ovr) peak.set(p.name, { ovr: p.rating.ovr, season: cs.seasonLabel });
    }
  }
  const legends = [...peak.entries()].sort((a, b) => b[1].ovr - a[1].ovr).slice(0, 10);

  const leagues = [...new Set(seasons.map((s) => s.league).filter(Boolean))] as string[];
  const lh = leagueHref(leagues[0]);

  // related clubs: same league, alphabetical neighbors for a crawl mesh
  const siblings = leagues[0]
    ? [...clubsBySlug().entries()]
        .filter(([s, list]) => s !== slug && list.some((c) => c.league === leagues[0]))
        .map(([s, list]) => ({ slug: s, name: list[list.length - 1].clubName }))
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];
  const idx = siblings.findIndex((s) => s.name.localeCompare(name) > 0);
  const related = siblings.slice(Math.max(0, (idx === -1 ? siblings.length : idx) - 3)).slice(0, 6);

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "38-0", item: SITE_URL },
      ...(leagues[0] && lh ? [{ "@type": "ListItem", position: 2, name: leagues[0], item: `${SITE_URL}${lh}` }] : []),
      { "@type": "ListItem", position: lh ? 3 : 2, name, item: `${SITE_URL}/clubs/${slug}` },
    ],
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
      <nav className="text-[11px] text-chalk-dim/70">
        <Link href="/" className="hover:text-chalk">38-0</Link>
        {leagues[0] && lh && (
          <>
            <span className="mx-1.5">/</span>
            <Link href={lh} className="hover:text-chalk">{leagues[0]}</Link>
          </>
        )}
      </nav>
      <h1 className="mt-2 font-display text-3xl font-bold">{name}</h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        {seasons.length} real {name} squads, {seasons[0].seasonLabel} to {seasons[seasons.length - 1].seasonLabel}
        {leagues.length > 0 && <> in the {leagues.join(" and ")}</>}. Best finish: #{bestFinish.cs.finalPosition} (
        {bestFinish.cs.seasonLabel}). Strongest squad: {strongest.cs.seasonLabel} (rated {strongest.str}). Every player
        below is draftable.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href={`/draft?club=${slug}`}
          className="rounded-full bg-grass px-5 py-2.5 text-sm font-semibold text-pitch-900"
        >
          Build an all-time {name} XI →
        </Link>
        <Link href="/records" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">
          Search the record book
        </Link>
      </div>

      <h2 className="mt-10 font-display text-lg font-semibold">Club legends by rating</h2>
      <ol className="mt-3 grid gap-1 sm:grid-cols-2">
        {legends.map(([player, e]) => (
          <li key={player} className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm">
            <span className="truncate">
              <span className="font-semibold">{displayName(player)}</span>{" "}
              <span className="text-chalk-dim">{e.season}</span>
            </span>
            <span className={`font-display font-bold tnum ${ovrTextClass(e.ovr)}`}>{e.ovr}</span>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 font-display text-lg font-semibold">Season by season</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-pitch-600/50">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-pitch-850 text-left text-[10px] uppercase tracking-wider text-chalk-dim">
              <th className="px-3 py-2">Season</th>
              <th className="py-2 text-center">Pos</th>
              <th className="py-2 text-center">Rating</th>
              <th className="px-3 py-2 text-right">Best player</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ cs, str, best }) => (
              <tr key={cs.id} className="border-t border-pitch-700/40">
                <td className="px-3 py-1.5 font-display tnum">{cs.seasonLabel}</td>
                <td className="py-1.5 text-center font-display tnum text-chalk-dim">{cs.finalPosition}</td>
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

      {related.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-sm font-semibold uppercase tracking-wider text-chalk-dim">
            More {leagues[0]} clubs
          </h2>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {related.map((r) => (
              <Link key={r.slug} href={`/clubs/${r.slug}`} className="text-chalk-dim hover:text-chalk">
                {r.name}
              </Link>
            ))}
          </div>
        </>
      )}

      <p className="mt-8 text-xs text-chalk-dim/60">
        Squad facts from Wikidata/Wikipedia (CC BY-SA). Ratings are original to 38-0, computed from public
        signals; they are opinions, not facts. Not affiliated with {name}.
      </p>
    </div>
  );
}
