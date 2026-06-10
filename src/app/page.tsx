import Link from "next/link";
import { HomeStats } from "@/components/HomeStats";

const LEGENDS = [
  "Marseille 1992-93",
  "Milan 1993-94",
  "Juventus 1997-98",
  "Internazionale 1997-98",
  "Manchester United 1998-99",
  "Bayern 2000-01",
  "Real Madrid 2002-03",
  "Arsenal 2003-04",
  "Chelsea 2004-05",
  "Gamba Osaka 2005",
  "Urawa Reds 2006",
  "Manchester United 2007-08",
  "Barcelona 2008-09",
  "Internazionale 2009-10",
  "Barcelona 2010-11",
  "Dortmund 2012-13",
  "Bayern 2012-13",
  "Atlético 2013-14",
  "Leicester 2015-16",
  "Monaco 2016-17",
  "Manchester City 2017-18",
  "Liverpool 2019-20",
  "Manchester City 2022-23",
];

function MarqueeRow() {
  const row = LEGENDS.map((l) => (
    <span key={l} className="flex shrink-0 items-center">
      <span className="px-4 font-display text-sm tracking-wide text-chalk-dim/70">{l}</span>
      <span className="text-grass/40">·</span>
    </span>
  ));
  return (
    <div className="relative overflow-hidden border-y border-pitch-600/40 py-3 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
      <div className="marquee-track">
        <div className="flex">{row}</div>
        <div className="flex" aria-hidden>
          {row}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="relative mx-auto max-w-5xl px-5">
      {/* floodlight beams */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[75vh] overflow-hidden">
        <div className="absolute -left-32 -top-44 h-[65vh] w-[42rem] rotate-[16deg] bg-[linear-gradient(196deg,oklch(0.86_0.07_162/0.11),transparent_56%)] blur-2xl" />
        <div className="absolute -right-32 -top-44 h-[65vh] w-[42rem] -rotate-[16deg] bg-[linear-gradient(164deg,oklch(0.86_0.07_162/0.11),transparent_56%)] blur-2xl" />
      </div>

      <section className="flex flex-col items-center pt-20 pb-14 text-center sm:pt-28">
        <p className="reveal chip-skew bg-grass text-pitch-900">
          <span>Draft · Manage · Go unbeaten</span>
        </p>

        <h1 className="mt-6 font-display text-[clamp(4.5rem,22vw,12rem)] font-bold leading-[0.82] tracking-tighter tnum">
          <span className="reveal inline-block" style={{ animationDelay: "120ms" }}>
            38
          </span>
          <span
            aria-hidden
            className="draw-bar mx-[0.06em] inline-block h-[0.11em] w-[0.5em] rounded-[0.02em] bg-gold align-[0.31em]"
          />
          <span className="reveal inline-block" style={{ animationDelay: "320ms" }}>
            0
          </span>
          <span className="sr-only">to</span>
        </h1>

        <p className="reveal mt-8 max-w-xl text-balance text-lg text-chalk-dim" style={{ animationDelay: "430ms" }}>
          Build an XI from thirty-five years of football history, then manage it through a full
          38-game season against the legends. One draw and perfection is gone for good.
        </p>

        <div className="reveal mt-10 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: "520ms" }}>
          <Link
            href="/daily"
            className="rounded-full bg-gold px-8 py-3.5 text-base font-semibold text-pitch-900 transition-transform duration-300 hover:scale-[1.04]"
          >
            Today&apos;s challenge
          </Link>
          <Link
            href="/draft"
            className="rounded-full border border-pitch-600 bg-pitch-800 px-8 py-3.5 text-base font-semibold text-chalk transition-colors duration-300 hover:border-grass/60"
          >
            Free play
          </Link>
        </div>

        <HomeStats />

        <ol className="mt-12 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 font-display text-sm tracking-wide">
          <li className="reveal text-chalk-dim" style={{ animationDelay: "640ms" }}>
            Champion
          </li>
          <li className="reveal text-pitch-600" style={{ animationDelay: "700ms" }}>
            →
          </li>
          <li className="reveal text-chalk" style={{ animationDelay: "760ms" }}>
            Invincible
          </li>
          <li className="reveal text-pitch-600" style={{ animationDelay: "820ms" }}>
            →
          </li>
          <li className="reveal font-semibold text-gold" style={{ animationDelay: "880ms" }}>
            Perfect
          </li>
        </ol>
      </section>

      <MarqueeRow />

      <section className="grid gap-8 py-12 sm:grid-cols-3 sm:gap-6">
        {(
          [
            ["01", "Roll the dice", "Every roll lands on a real club-season: six leagues, 1990 to today, four thousand squads."],
            ["02", "Draft and manage", "Pick one real player per roll. Build chemistry, choose a formation, set your mentality match by match."],
            ["03", "Chase 38-0", "Play the season game by game. Watch the table. Survive the boss fixtures. Hold your nerve."],
          ] as const
        ).map(([n, title, copy]) => (
          <div key={n}>
            <div className="font-display text-sm tnum text-grass">{n}</div>
            <h3 className="mt-2 font-display text-lg font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-chalk-dim">{copy}</p>
          </div>
        ))}
      </section>

      <div className="h-10" />
    </div>
  );
}
