import type { Metadata } from "next";
import Link from "next/link";
import { bestXIOfYear, seasonYears, DECADES } from "@/lib/clubdata";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Team of the year, every year since 1990",
  description:
    "The computed best XI of every football year from 1990 to today, across six leagues — by original ratings, not votes. Pick a year and argue.",
  alternates: { canonical: "/best-xi" },
};

export default function BestXIIndex() {
  const years = seasonYears();
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-gold text-pitch-900">
        <span>Team of the year</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">Every year has a best XI</h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        Computed from the ratings, not voted. Pick a year — your birth year is the classic argument
        starter.
      </p>

      <h2 className="mt-7 font-display text-lg font-semibold">Team of the decade</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {DECADES.map((d) => (
          <Link
            key={d}
            href={`/team-of-the-decade/${d}s`}
            className="rounded-xl border border-gold/40 bg-gold/5 py-3 text-center font-display font-bold tnum text-gold transition-colors hover:border-gold/70"
          >
            {d}s
          </Link>
        ))}
      </div>

      <h2 className="mt-8 font-display text-lg font-semibold">Or a single year</h2>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
        {years.map((y) => {
          const st = bestXIOfYear(y)[10];
          return (
            <Link
              key={y}
              href={`/best-xi/${y}`}
              title={st ? `${st.name} leads the line` : undefined}
              className="rounded-xl border border-pitch-600/60 bg-pitch-850 py-3 text-center font-display font-bold tnum transition-colors hover:border-grass/60"
            >
              {y}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
