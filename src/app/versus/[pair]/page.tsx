import type { Metadata } from "next";
import Link from "next/link";
import { playersBySlug, versusPairs, CareerStint } from "@/lib/clubdata";
import { ovrTextClass } from "@/components/tokens";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return versusPairs().map(({ pair }) => ({ pair }));
}

function sideStats(career: CareerStint[]) {
  const peak = career.reduce((a, b) => (b.ovr >= a.ovr ? b : a));
  const clubs = new Set(career.map((s) => s.cs.clubName)).size;
  const elite = career.filter((s) => s.ovr >= 90).length;
  return { peak, clubs, elite, span: `${career[0].cs.seasonLabel} – ${career[career.length - 1].cs.seasonLabel}` };
}

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }): Promise<Metadata> {
  const { pair } = await params;
  const entry = versusPairs().find((p) => p.pair === pair);
  if (!entry) return {};
  const players = playersBySlug();
  const a = players.get(entry.a)![0].display;
  const b = players.get(entry.b)![0].display;
  return {
    title: `${a} vs ${b}: career head-to-head`,
    description: `${a} against ${b}, season by season: peak ratings, elite seasons, clubs and longevity from the 38-0 record book. Settle the argument, then draft them both.`,
    alternates: { canonical: `/versus/${pair}` },
  };
}

export default async function VersusPage({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const entry = versusPairs().find((p) => p.pair === pair);
  if (!entry) return null;
  const players = playersBySlug();
  const A = players.get(entry.a)!;
  const B = players.get(entry.b)!;
  const sa = sideStats(A);
  const sb = sideStats(B);

  const rows: [string, string | number, string | number, boolean | null][] = [
    ["Peak rating", sa.peak.ovr, sb.peak.ovr, sa.peak.ovr === sb.peak.ovr ? null : sa.peak.ovr > sb.peak.ovr],
    ["Seasons of 90+", sa.elite, sb.elite, sa.elite === sb.elite ? null : sa.elite > sb.elite],
    ["Seasons in the book", A.length, B.length, A.length === B.length ? null : A.length > B.length],
    ["Clubs", sa.clubs, sb.clubs, null],
  ];

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-gold text-pitch-900">
        <span>Head-to-head</span>
      </p>
      <h1 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
        <Link href={`/players/${entry.a}`} className="hover:text-grass">{A[0].display}</Link>
        <span className="font-poster mx-3 text-gold">v</span>
        <Link href={`/players/${entry.b}`} className="hover:text-grass">{B[0].display}</Link>
      </h1>
      <p className="mt-2 text-sm text-chalk-dim">
        {sa.span} against {sb.span}, by the record book&apos;s original ratings.
      </p>

      <div className="mt-7 overflow-hidden rounded-2xl border border-pitch-600/60">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-pitch-800 text-[11px] uppercase tracking-wider text-chalk-dim">
              <th className="px-4 py-2 text-right">{A[0].display.split(" ").slice(-1)[0]}</th>
              <th className="py-2 text-center"> </th>
              <th className="px-4 py-2 text-left">{B[0].display.split(" ").slice(-1)[0]}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, va, vb, aWins]) => (
              <tr key={label} className="border-t border-pitch-700/40">
                <td className={`px-4 py-2.5 text-right font-display text-lg font-bold tnum ${aWins === true ? "text-gold" : "text-chalk"}`}>
                  {va}
                </td>
                <td className="py-2.5 text-center text-[11px] uppercase tracking-wider text-chalk-dim">{label}</td>
                <td className={`px-4 py-2.5 text-left font-display text-lg font-bold tnum ${aWins === false ? "text-gold" : "text-chalk"}`}>
                  {vb}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-7 grid gap-6 sm:grid-cols-2">
        {[{ career: A, s: sa, slug: entry.a }, { career: B, s: sb, slug: entry.b }].map(({ career, s, slug }) => (
          <div key={slug}>
            <h2 className="text-[11px] uppercase tracking-wider text-chalk-dim">
              {career[0].display} · best seasons
            </h2>
            <ul className="mt-2 space-y-1">
              {[...career].sort((a, b) => b.ovr - a.ovr).slice(0, 6).map((st) => (
                <li key={st.cs.id} className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-1.5 text-sm">
                  <span className="truncate text-chalk-dim">
                    {st.cs.seasonLabel} · {st.cs.clubName}
                  </span>
                  <span className={`font-display font-bold tnum ${ovrTextClass(st.ovr)}`}>{st.ovr}</span>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-right">
              <Link href={`/players/${slug}`} className="text-xs text-chalk-dim underline-offset-2 hover:text-chalk hover:underline">
                full career →
              </Link>
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/draft" className="rounded-full bg-grass px-5 py-2.5 text-sm font-semibold text-pitch-900">
          Draft them both →
        </Link>
      </div>

      <p className="mt-8 text-xs text-chalk-dim/60">
        Ratings are original to 38-0, computed from public signals; they are opinions, not facts.
      </p>
    </div>
  );
}
