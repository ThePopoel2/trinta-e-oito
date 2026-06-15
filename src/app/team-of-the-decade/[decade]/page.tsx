import type { Metadata } from "next";
import Link from "next/link";
import { bestXIOfDecade, DECADES } from "@/lib/clubdata";
import { SITE_URL } from "@/lib/site";
import { ovrTextClass } from "@/components/tokens";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return DECADES.map((d) => ({ decade: `${d}s` }));
}

const LINES: [string, string][] = [["GK", "Goalkeeper"], ["DEF", "Defence"], ["MID", "Midfield"], ["FWD", "Attack"]];

export async function generateMetadata({ params }: { params: Promise<{ decade: string }> }): Promise<Metadata> {
  const { decade } = await params;
  const d = Number(decade.replace("s", ""));
  if (!DECADES.includes(d)) return {};
  const xi = bestXIOfDecade(d);
  const front = xi.filter((e) => e.position === "FWD").map((e) => e.name).join(", ");
  return {
    title: `The team of the ${decade}: football's best XI of the decade`,
    description: `The highest-rated XI across the whole ${decade}, six leagues, by original ratings: ${front} up top. The definitive argument-starter. Draft your own in 38-0.`,
    alternates: { canonical: `/team-of-the-decade/${decade}` },
  };
}

export default async function TeamOfDecadePage({ params }: { params: Promise<{ decade: string }> }) {
  const { decade } = await params;
  const d = Number(decade.replace("s", ""));
  if (!DECADES.includes(d)) return null;
  const xi = bestXIOfDecade(d);
  if (xi.length < 11) return null;
  const i = DECADES.indexOf(d);

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Team of the ${decade}`,
    url: `${SITE_URL}/team-of-the-decade/${decade}`,
    itemListElement: xi.map((e, n) => ({ "@type": "ListItem", position: n + 1, name: `${e.name} (${e.club})` })),
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
      <nav className="text-[11px] text-chalk-dim/70">
        <Link href="/" className="hover:text-chalk">38-0</Link>
        <span className="mx-1.5">/</span>
        <Link href="/best-xi" className="hover:text-chalk">Best XIs</Link>
      </nav>
      <p className="mt-2 chip-skew bg-gold text-pitch-900">
        <span>Team of the decade</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">
        The team of the <span className="font-poster text-4xl tracking-wide text-gold">{decade}</span>
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        Each player&apos;s single best season across the {decade}, assembled into the strongest possible
        eleven. Six leagues, computed from original ratings, not voted. Come and disagree.
      </p>

      <div className="mt-7 space-y-6">
        {LINES.map(([pos, label]) => (
          <div key={pos}>
            <h2 className="text-[11px] uppercase tracking-wider text-chalk-dim">{label}</h2>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {xi.filter((e) => e.position === pos).map((e) => (
                <li key={e.slug} className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm">
                  <span className="truncate">
                    <Link href={`/players/${e.slug}`} className="font-semibold hover:text-grass">{e.name}</Link>{" "}
                    <span className="text-chalk-dim">{e.club} · {e.season}</span>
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
          <Link href={`/team-of-the-decade/${DECADES[i - 1]}s`} className="text-chalk-dim hover:text-chalk">← {DECADES[i - 1]}s</Link>
        ) : (
          <span />
        )}
        {i < DECADES.length - 1 ? (
          <Link href={`/team-of-the-decade/${DECADES[i + 1]}s`} className="text-chalk-dim hover:text-chalk">{DECADES[i + 1]}s →</Link>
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
