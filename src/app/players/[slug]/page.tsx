import type { Metadata } from "next";
import Link from "next/link";
import { notablePlayers, clubSlug } from "@/lib/clubdata";
import { LEAGUE_SLUGS } from "@/lib/leagues";
import { SITE_URL } from "@/lib/site";
import { ovrTextClass } from "@/components/tokens";
import { RatingSparkline } from "@/components/RatingSparkline";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [...notablePlayers().keys()].map((slug) => ({ slug }));
}

function leaguePath(league: string | undefined): string | null {
  if (!league) return null;
  const e = Object.entries(LEAGUE_SLUGS).find(([, n]) => n === league);
  return e ? e[0] : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const career = notablePlayers().get(slug);
  if (!career) return {};
  const name = career[0].display;
  const clubs = [...new Set(career.map((s) => s.cs.clubName))];
  return {
    title: `${name}: career seasons, clubs and ratings`,
    description: `${name} season by season: ${career.length} seasons at ${clubs.slice(0, 4).join(", ")}${clubs.length > 4 ? ` and ${clubs.length - 4} more` : ""}, ${career[0].cs.seasonLabel} to ${career[career.length - 1].cs.seasonLabel}, with per-season ratings. Draft ${name} in 38-0, the free football history game.`,
    alternates: { canonical: `/players/${slug}` },
  };
}

export default async function PlayerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const career = notablePlayers().get(slug);
  if (!career) return null;
  const name = career[0].display;
  // ties resolve to the latest season: prime years read truer than breakout ones
  const peak = career.reduce((a, b) => (b.ovr >= a.ovr ? b : a));
  const clubs = [...new Set(career.map((s) => s.cs.clubName))];

  // one point per season (highest OVR if a transfer split the season), chronological
  const bySeason = new Map<string, number>();
  for (const s of career) bySeason.set(s.cs.seasonLabel, Math.max(bySeason.get(s.cs.seasonLabel) ?? 0, s.ovr));
  const sparkPoints = [...bySeason.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([season, ovr]) => ({ season, ovr }));

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "38-0", item: SITE_URL },
      { "@type": "ListItem", position: 2, name, item: `${SITE_URL}/players/${slug}` },
    ],
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
      <nav className="text-[11px] text-chalk-dim/70">
        <Link href="/" className="hover:text-chalk">38-0</Link>
        <span className="mx-1.5">/</span>
        <Link href="/records" className="hover:text-chalk">Record book</Link>
      </nav>
      <h1 className="mt-2 font-display text-3xl font-bold">{name}</h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        {career.length} seasons in the record book, {career[0].cs.seasonLabel} to{" "}
        {career[career.length - 1].cs.seasonLabel}, across {clubs.length} club{clubs.length === 1 ? "" : "s"}. Peak
        rating <span className={`font-display font-bold tnum ${ovrTextClass(peak.ovr)}`}>{peak.ovr}</span> at{" "}
        {peak.cs.clubName} ({peak.cs.seasonLabel}). Every season below is draftable.
      </p>
      <div className="mt-5 flex gap-2">
        <Link href="/draft" className="rounded-full bg-grass px-5 py-2.5 text-sm font-semibold text-pitch-900">
          Draft now
        </Link>
        <Link href="/puzzle" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">
          Guess the XI
        </Link>
      </div>

      <RatingSparkline points={sparkPoints} />

      <h2 className="mt-10 font-display text-lg font-semibold">Career, season by season</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-pitch-600/50">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-pitch-850 text-left text-[10px] uppercase tracking-wider text-chalk-dim">
              <th className="px-3 py-2">Season</th>
              <th className="py-2">Club</th>
              <th className="py-2 text-center">Pos</th>
              <th className="px-3 py-2 text-right">Rating</th>
            </tr>
          </thead>
          <tbody>
            {career.map((s) => {
              const lp = leaguePath(s.cs.league);
              return (
                <tr key={s.cs.id} className="border-t border-pitch-700/40">
                  <td className="px-3 py-1.5 font-display tnum">
                    {lp ? (
                      <Link href={`/leagues/${lp}/${s.cs.seasonLabel}`} className="hover:text-chalk">
                        {s.cs.seasonLabel}
                      </Link>
                    ) : (
                      s.cs.seasonLabel
                    )}
                  </td>
                  <td className="truncate py-1.5">
                    <Link href={`/clubs/${clubSlug(s.cs.clubName)}`} className="hover:text-grass">
                      {s.cs.clubName}
                    </Link>
                  </td>
                  <td className="py-1.5 text-center text-chalk-dim">{s.role}</td>
                  <td className={`px-3 py-1.5 text-right font-display font-bold tnum ${ovrTextClass(s.ovr)}`}>{s.ovr}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-8 text-xs text-chalk-dim/60">
        Squad facts from Wikidata/Wikipedia (CC BY-SA). Ratings are original to 38-0, computed from public
        signals; they are opinions, not facts. Same-name careers may merge.{" "}
        <Link href="/about" className="underline-offset-2 hover:underline">Corrections and removals</Link> are honored.
      </p>
    </div>
  );
}
