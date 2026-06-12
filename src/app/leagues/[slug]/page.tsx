import type { Metadata } from "next";
import Link from "next/link";
import { aggregateStrength, ClubSeason } from "@/engine";
import { LEAGUE_SLUGS } from "@/lib/leagues";
import { allClubSeasons, clubSlug, seasonsByLeague } from "@/lib/clubdata";

export const dynamic = "force-static";

export function generateStaticParams() {
  return Object.keys(LEAGUE_SLUGS).map((slug) => ({ slug }));
}

function loadLeague(league: string): ClubSeason[] {
  return allClubSeasons().filter((c) => c.league === league);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const league = LEAGUE_SLUGS[slug];
  if (!league) return {};
  return {
    title: `${league} squads and legends`,
    description: `Every ${league} squad in 38-0: draft real ${league} players from three decades of history and chase the perfect 38-0 season. Free browser football game.`,
    alternates: { canonical: `/leagues/${slug}` },
  };
}

export default async function LeaguePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const league = LEAGUE_SLUGS[slug];
  if (!league) return null;
  const seasons = loadLeague(league);

  const years = seasons.map((c) => c.seasonLabel).sort();
  const topSquads = seasons
    .map((c) => {
      const s = aggregateStrength(c.players);
      return { c, str: (s.att + s.def) / 2 };
    })
    .sort((a, b) => b.str - a.str)
    .slice(0, 12);

  const peak = new Map<string, { ovr: number; club: string; season: string }>();
  for (const c of seasons) {
    for (const p of c.players) {
      const e = peak.get(p.name);
      if (!e || p.rating.ovr > e.ovr) peak.set(p.name, { ovr: p.rating.ovr, club: c.clubName, season: c.seasonLabel });
    }
  }
  const topPlayers = [...peak.entries()].sort((a, b) => b[1].ovr - a[1].ovr).slice(0, 20);

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-grass text-pitch-900">
        <span>{league}</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">{league} in 38-0</h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        {seasons.length.toLocaleString()} real {league} squads from {years[0]} to {years[years.length - 1]},
        every one draftable. Roll the dice, land on a season, sign one player, and build an XI good enough
        to go 38 games unbeaten.
      </p>
      <div className="mt-5 flex gap-2">
        <Link href="/draft" className="rounded-full bg-grass px-5 py-2.5 text-sm font-semibold text-pitch-900">
          Draft now
        </Link>
        <Link href="/records" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">
          Browse the record book
        </Link>
      </div>

      <h2 className="mt-10 font-display text-lg font-semibold">Strongest {league} squads</h2>
      <ol className="mt-3 space-y-1">
        {topSquads.map(({ c, str }, i) => (
          <li key={c.id} className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm">
            <span>
              <span className="font-display tnum text-chalk-dim">{i + 1}.</span>{" "}
              <span className="font-semibold">{c.clubName}</span>{" "}
              <span className="text-chalk-dim">{c.seasonLabel}</span>
            </span>
            <span className="font-display font-bold tnum text-grass">{Math.round(str)}</span>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 font-display text-lg font-semibold">Highest-rated {league} players</h2>
      <ol className="mt-3 grid gap-1 sm:grid-cols-2">
        {topPlayers.map(([name, e]) => (
          <li key={name} className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm">
            <span className="truncate">
              <span className="font-semibold">{name}</span>{" "}
              <span className="text-chalk-dim">{e.club} {e.season}</span>
            </span>
            <span className={`font-display font-bold tnum ${e.ovr >= 90 ? "text-gold" : "text-grass"}`}>{e.ovr}</span>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 font-display text-lg font-semibold">Season by season</h2>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 font-display text-sm tnum">
        {(seasonsByLeague().get(league) ?? []).map((s) => (
          <Link key={s} href={`/leagues/${slug}/${s}`} className="text-chalk-dim hover:text-chalk">
            {s}
          </Link>
        ))}
      </div>

      <h2 className="mt-10 font-display text-lg font-semibold">Every {league} club</h2>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
        {[...new Map(seasons.map((c) => [clubSlug(c.clubName), c.clubName])).entries()]
          .sort((a, b) => a[1].localeCompare(b[1]))
          .map(([slug2, name]) => (
            <Link key={slug2} href={`/clubs/${slug2}`} className="text-chalk-dim hover:text-chalk">
              {name}
            </Link>
          ))}
      </div>

      <p className="mt-8 text-xs text-chalk-dim/60">
        Squad facts from Wikidata/Wikipedia (CC BY-SA). Ratings are original to 38-0 and computed from
        public signals; they are opinions, not facts.
      </p>
    </div>
  );
}
