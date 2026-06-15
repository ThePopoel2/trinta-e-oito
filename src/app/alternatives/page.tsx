import type { Metadata } from "next";
import Link from "next/link";
import { COMPETITORS } from "@/lib/competitors";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Free football game alternatives, in your browser",
  description:
    "Free, browser-based alternatives to Football Manager, EA FC, Top Eleven and Online Soccer Manager. Draft real historic squads and chase a perfect season in 38-0.",
  alternates: { canonical: "/alternatives" },
};

export default function AlternativesIndex() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-grass text-pitch-900">
        <span>Alternatives</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">Looking for a free football game?</h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        38-0 is free, runs in any browser, needs no install and no signup. You draft an XI from real
        squads across 35 years of history and try to win a whole season without dropping a point.
        Here is how it compares to the games people usually mean.
      </p>

      <div className="mt-6 space-y-2">
        {COMPETITORS.map((c) => (
          <Link
            key={c.slug}
            href={`/alternatives/${c.slug}`}
            className="flex items-center justify-between rounded-xl border border-pitch-600/60 bg-pitch-850 px-4 py-3 transition-colors hover:border-grass/50"
          >
            <span>
              <span className="font-display font-semibold">Free {c.name} alternative</span>
              <span className="mt-0.5 block text-xs text-chalk-dim">{c.searchAngle}</span>
            </span>
            <span className="shrink-0 text-grass">→</span>
          </Link>
        ))}
      </div>

      <div className="mt-8 flex gap-2">
        <Link href="/draft" className="rounded-full bg-grass px-6 py-2.5 text-sm font-semibold text-pitch-900">
          Just play it →
        </Link>
      </div>
    </div>
  );
}
