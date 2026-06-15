import Link from "next/link";
import { HomeStats } from "@/components/HomeStats";
import { ResumeCard } from "@/components/ResumeCard";
import { SupportPanel } from "@/components/Support";
import { T } from "@/components/LangProvider";

const FAQ = [
  ["Is 38-0 free?", "Yes. The whole game is free with no ads and no signup. An optional 2.99 supporter pass unlocks cosmetic themes only — nothing competitive is sold."],
  ["What is the daily challenge?", "Every day, everyone in the world gets the same dice rolls. Draft the best XI you can from them, play the season once, and compare on the global leaderboard."],
  ["Are the players real?", "Yes — every squad is a real club-season from the Premier League, La Liga, Serie A, Bundesliga, Ligue 1 or J1 League, 1990 to today, built from open data. Ratings are original estimates computed from the public record."],
  ["What does 38-0 mean?", "A perfect league season: 38 games, 38 wins, no draws, no defeats. No real top-flight club has ever done it. One draw and perfection is gone."],
] as const;

const FAQ_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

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
      <span className="px-4 font-display text-sm tracking-wide text-chalk-dim">{l}</span>
      <span className="text-grass/70">·</span>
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

      <section className="flex flex-col items-center pt-16 pb-14 text-center sm:pt-24">
        <p className="reveal chip-skew bg-grass text-pitch-900">
          <span><T k="home.chip">Draft · Manage · Go unbeaten</T></span>
        </p>

        <h1 className="mt-6 font-poster text-[clamp(5rem,24vw,13rem)] leading-[0.92] tracking-wide tnum">
          <span aria-hidden className="reveal inline-block" style={{ animationDelay: "120ms" }}>
            38
          </span>
          <span
            aria-hidden
            className="draw-bar mx-[0.07em] inline-block h-[0.09em] w-[0.46em] rounded-[0.02em] bg-gold align-[0.33em]"
          />
          <span aria-hidden className="reveal inline-block" style={{ animationDelay: "320ms" }}>
            0
          </span>
          <span className="sr-only">38-0: the unbeaten season, a free browser football game</span>
        </h1>

        <p className="reveal mt-7 max-w-xl text-balance text-lg text-chalk-dim" style={{ animationDelay: "430ms" }}>
          <T k="home.tagline">
            Build an XI from thirty-five years of football history, then manage it through a full
            38-game season against the legends. One draw and perfection is gone for good.
          </T>
        </p>

        {/* featured fixture: today's shared challenge, front and center */}
        <Link
          href="/daily"
          className="reveal group mt-10 block w-full max-w-md overflow-hidden rounded-2xl border border-gold/35 bg-pitch-850 text-left transition-colors duration-300 hover:border-gold/70"
          style={{ animationDelay: "520ms" }}
        >
          <div className="flex items-center justify-between border-b border-pitch-700/60 px-5 py-2.5">
            <span className="chip-skew bg-gold text-pitch-900">
              <span>Liga do Dia</span>
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-chalk-dim/70">
              <T k="home.oneAttempt">one attempt · today</T>
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <div className="whitespace-nowrap font-poster text-[clamp(1.15rem,5.2vw,1.5rem)] uppercase leading-tight tracking-wide">
                <T k="home.yourXi">Your XI</T> <span className="text-chalk-dim/50">v</span> History
              </div>
              <p className="mt-1 text-xs text-chalk-dim">
                <T k="home.vsHistory">Everyone gets the same dice today. Top the global table.</T>
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-pitch-900 transition-transform duration-300 group-hover:scale-[1.05]">
              <T k="home.kickoff">Kick off →</T>
            </span>
          </div>
        </Link>

        <Link
          href="/play"
          className="reveal mt-4 text-sm text-chalk-dim underline-offset-4 hover:text-chalk hover:underline"
          style={{ animationDelay: "600ms" }}
        >
          <T k="home.allModes">All nine game modes →</T>
        </Link>

        <p className="reveal mt-5 text-xs uppercase tracking-[0.2em] text-chalk-dim/60" style={{ animationDelay: "640ms" }}>
          <T k="home.trust">Free · no signup · plays in your browser</T>
        </p>

        <ResumeCard />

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
            <h2 className="mt-2 font-display text-lg font-semibold">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-chalk-dim">{copy}</p>
          </div>
        ))}
      </section>

      <div className="py-4">
        <SupportPanel />
      </div>

      <section className="border-t border-pitch-600/40 py-12">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_LD) }} />
        <h2 className="font-display text-lg font-semibold">Questions, answered</h2>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <h3 className="font-display text-sm font-semibold text-grass">{q}</h3>
              <p className="mt-1 text-sm leading-relaxed text-chalk-dim">{a}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="h-10" />
    </div>
  );
}
