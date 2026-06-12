import type { Metadata } from "next";
import Link from "next/link";
import { nations, notablePlayers, XIEntry } from "@/lib/clubdata";
import { flagOf } from "@/lib/flags";
import { ovrTextClass } from "@/components/tokens";

export const dynamic = "force-static";
export const dynamicParams = false;

function bySlug(): Map<string, { nation: string; players: XIEntry[] }> {
  const out = new Map<string, { nation: string; players: XIEntry[] }>();
  for (const [nation, v] of nations()) out.set(v.slug, { nation, players: v.players });
  return out;
}

export function generateStaticParams() {
  return [...nations().values()].map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = bySlug().get(slug);
  if (!entry) return {};
  const top = entry.players.slice(0, 3).map((p) => p.name).join(", ");
  return {
    title: `${entry.nation}'s greatest players, rated`,
    description: `Every ${entry.nation} player in the 38-0 record book, ranked by peak rating: ${top} and ${entry.players.length - 3} more, 1990–2026. All draftable.`,
    alternates: { canonical: `/nations/${slug}` },
  };
}

export default async function NationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = bySlug().get(slug);
  if (!entry) return null;
  const flag = flagOf(entry.nation);
  const notable = notablePlayers();

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-grass text-pitch-900">
        <span>Nation</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">
        {flag && <span className="mr-2">{flag}</span>}
        {entry.nation}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        {entry.players.length.toLocaleString()} {entry.nation} players in the record book, ranked by
        their best-ever season rating. Every one is draftable.
      </p>
      <div className="mt-5 flex gap-2">
        <Link href="/draft" className="rounded-full bg-grass px-5 py-2.5 text-sm font-semibold text-pitch-900">
          Draft now
        </Link>
        <Link href="/records" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">
          Record book
        </Link>
      </div>

      <h2 className="mt-10 font-display text-lg font-semibold">Top 30 by peak rating</h2>
      <ol className="mt-3 grid gap-1 sm:grid-cols-2">
        {entry.players.slice(0, 30).map((p, i) => (
          <li key={p.slug} className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm">
            <span className="truncate">
              <span className="font-display tnum text-chalk-dim">{i + 1}.</span>{" "}
              {notable.has(p.slug) ? (
                <Link href={`/players/${p.slug}`} className="font-semibold hover:text-grass">
                  {p.name}
                </Link>
              ) : (
                <span className="font-semibold">{p.name}</span>
              )}{" "}
              <span className="text-chalk-dim">
                {p.club} {p.season}
              </span>
            </span>
            <span className={`font-display font-bold tnum ${ovrTextClass(p.ovr)}`}>{p.ovr}</span>
          </li>
        ))}
      </ol>

      <p className="mt-8 text-xs text-chalk-dim/60">
        Squad facts from Wikidata/Wikipedia (CC BY-SA). Ratings are original to 38-0; they are
        opinions, not facts.
      </p>
    </div>
  );
}
