import type { Metadata } from "next";
import Link from "next/link";
import { playersBySlug, versusPairs } from "@/lib/clubdata";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Career head-to-heads: football's great arguments",
  description:
    "Messi v Ronaldo, Gerrard v Lampard, Xavi v Iniesta — career head-to-heads from the 38-0 record book, settled by ratings.",
  alternates: { canonical: "/versus" },
};

export default function VersusIndex() {
  const players = playersBySlug();
  const pairs = versusPairs();
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-gold text-pitch-900">
        <span>Head-to-head</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">The great arguments</h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        Settled by the record book&apos;s ratings. Or started by them.
      </p>
      <ul className="mt-6 space-y-1.5">
        {pairs.map(({ pair, a, b }) => (
          <li key={pair}>
            <Link
              href={`/versus/${pair}`}
              className="flex items-center justify-center gap-3 rounded-xl border border-pitch-600/60 bg-pitch-850 px-4 py-3 text-sm font-semibold transition-colors hover:border-gold/50"
            >
              <span className="flex-1 truncate text-right">{players.get(a)![0].display}</span>
              <span className="font-poster text-gold">v</span>
              <span className="flex-1 truncate">{players.get(b)![0].display}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
