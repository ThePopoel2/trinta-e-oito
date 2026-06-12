import type { Metadata } from "next";
import Link from "next/link";
import { bestXIOfYear, seasonYears } from "@/lib/clubdata";
import { SITE_URL } from "@/lib/site";
import { ovrTextClass } from "@/components/tokens";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return seasonYears().map((y) => ({ year: String(y) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }): Promise<Metadata> {
  const { year } = await params;
  const xi = bestXIOfYear(Number(year));
  const front = xi.filter((e) => e.position === "FWD").map((e) => e.name).join(", ");
  return {
    title: `The best XI of ${year}: the highest-rated team in football`,
    description: `The strongest possible XI from the ${year} season across six leagues, by rating: ${front} up front. Argue with it, then draft your own in 38-0.`,
    alternates: { canonical: `/best-xi/${year}` },
  };
}

const LINES: [string, string][] = [["GK", "Goalkeeper"], ["DEF", "Defence"], ["MID", "Midfield"], ["FWD", "Attack"]];

export default async function BestXIPage({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  const y = Number(year);
  const xi = bestXIOfYear(y);
  if (xi.length < 11) return null;
  const years = seasonYears();
  const i = years.indexOf(y);

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Best XI of ${year}`,
    url: `${SITE_URL}/best-xi/${year}`,
    itemListElement: xi.map((e, n) => ({ "@type": "ListItem", position: n + 1, name: `${e.name} (${e.club})` })),
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
      <p className="chip-skew bg-gold text-pitch-900">
        <span>Team of the year</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">
        The best XI of <span className="font-poster text-4xl tracking-wide text-gold">{year}</span>
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        The highest-rated eleven from every {year} squad across six leagues, in a 4-3-3. Computed,
        not voted — argue accordingly.
      </p>

      <div className="mt-7 space-y-6">
        {LINES.map(([pos, label]) => (
          <div key={pos}>
            <h2 className="text-[11px] uppercase tracking-wider text-chalk-dim">{label}</h2>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {xi.filter((e) => e.position === pos).map((e) => (
                <li key={e.slug} className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm">
                  <span className="truncate">
                    <Link href={`/players/${e.slug}`} className="font-semibold hover:text-grass">
                      {e.name}
                    </Link>{" "}
                    <span className="text-chalk-dim">
                      {e.club} · {e.role}
                    </span>
                  </span>
                  <span className={`font-display font-bold tnum ${ovrTextClass(e.ovr)}`}>{e.ovr}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/draft" className="rounded-full bg-grass px-5 py-2.5 text-sm font-semibold text-pitch-900">
          Draft your own XI →
        </Link>
      </div>

      <div className="mt-6 flex items-center justify-between text-sm">
        {i > 0 ? (
          <Link href={`/best-xi/${years[i - 1]}`} className="text-chalk-dim hover:text-chalk">← {years[i - 1]}</Link>
        ) : (
          <span />
        )}
        {i < years.length - 1 ? (
          <Link href={`/best-xi/${years[i + 1]}`} className="text-chalk-dim hover:text-chalk">{years[i + 1]} →</Link>
        ) : (
          <span />
        )}
      </div>

      <p className="mt-8 text-xs text-chalk-dim/60">
        Ratings are original to 38-0, computed from public signals; they are opinions, not facts.
      </p>
    </div>
  );
}
