import type { Metadata } from "next";
import Link from "next/link";
import { nations } from "@/lib/clubdata";
import { flagOf } from "@/lib/flags";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Every footballing nation, ranked by its players",
  description:
    "Each nation's greatest players in the 38-0 record book, 1990–2026, ranked by peak rating. Pick a country.",
  alternates: { canonical: "/nations" },
};

export default function NationsIndex() {
  const list = [...nations().entries()].sort((a, b) => b[1].players.length - a[1].players.length);
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-grass text-pitch-900">
        <span>Nations</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">Pick a country</h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        {list.length} nations with a real footprint in the record book, ranked by how many of their
        players made it.
      </p>
      <ul className="mt-6 grid gap-1 sm:grid-cols-2">
        {list.map(([nation, v]) => (
          <li key={v.slug}>
            <Link
              href={`/nations/${v.slug}`}
              className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm transition-colors hover:bg-pitch-800"
            >
              <span className="truncate">
                {flagOf(nation) && <span className="mr-1.5">{flagOf(nation)}</span>}
                <span className="font-semibold">{nation}</span>
              </span>
              <span className="font-display tnum text-chalk-dim">{v.players.length.toLocaleString()}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
