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
      <span className="px-5 font-poster text-2xl uppercase tracking-wide text-chalk-dim sm:text-3xl">{l}</span>
      <span className="text-grass">·</span>
    </span>
  ));
  return (
    <div className="relative overflow-hidden border-y border-pitch-600/60 py-4 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <div className="marquee-track">
        <div className="flex">{row}</div>
        <div className="flex" aria-hidden>
          {row}
        </div>
      </div>
    </div>
  );
}

/** The 38 floodlights: one per game, lit in sequence on load. Decorative
 * on the home page; the real tracker lives in the season view. */
function FloodlightRow() {
  return (
    <div aria-hidden className="grid grid-cols-19 gap-1 sm:grid-cols-38 sm:gap-1.5">
      {Array.from({ length: 38 }, (_, i) => (
        <span
          key={i}
          className="pop h-4 rounded-[3px] bg-grass shadow-[0_0_14px_oklch(0.83_0.15_80/0.45)] sm:h-10"
          style={{ animationDelay: `${700 + i * 28}ms` }}
        />
      ))}
    </div>
  );
}

const MODES = [
  ["/career", "Career", "Survive season after season. Three players leave every summer."],
  ["/draft", "Free play", "Unlimited drafts, any era, any league."],
  ["/duel", "Duel", "Same dice, one couch, one winner."],
  ["/puzzle", "Guess the XI", "Name the mystery squad from its players."],
  ["/liar", "Liar's XI", "One player never wore the shirt. Spot the impostor."],
] as const;

export default function Home() {
  return (
    <div className="relative overflow-x-clip">
      {/* sodium floodlight beams */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[90vh] overflow-hidden">
        <div className="absolute -left-[20%] -top-64 h-[80vh] w-[70%] rotate-[18deg] bg-[radial-gradient(closest-side,oklch(0.83_0.15_80/0.16),transparent)]" />
        <div className="absolute -right-[20%] -top-64 h-[80vh] w-[70%] -rotate-[18deg] bg-[radial-gradient(closest-side,oklch(0.83_0.15_80/0.12),transparent)]" />
      </div>

      <section className="mx-auto grid max-w-6xl items-end gap-10 px-5 pt-10 pb-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.2fr_1fr] lg:gap-16 lg:pb-16">
        <div className="text-center lg:text-left">
          <p className="reveal inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.3em] text-grass">
            <span className="live-dot hidden h-2 w-2 rounded-full bg-rust sm:inline-block" />
            <T k="home.chip">Draft · Manage · Go unbeaten</T>
          </p>

          <h1 className="mt-6 flex items-center justify-center gap-[0.08em] font-poster text-[clamp(6.5rem,30vw,13rem)] leading-none tnum [perspective:800px] lg:justify-start">
            <span aria-hidden className="flap flap-in">3</span>
            <span aria-hidden className="flap flap-in" style={{ animationDelay: "120ms" }}>
              8
            </span>
            <span
              aria-hidden
              className="draw-bar mx-[0.04em] inline-block h-[0.09em] w-[0.28em] bg-grass shadow-[0_0_40px_oklch(0.83_0.15_80/0.7)]"
            />
            <span aria-hidden className="flap flap-in text-grass" style={{ animationDelay: "300ms" }}>
              0
            </span>
            <span className="sr-only">38-0: the unbeaten season, a free browser football game</span>
          </h1>

          <p
            className="reveal mx-auto mt-8 max-w-xl text-pretty text-base leading-relaxed text-chalk-dim sm:text-lg lg:mx-0"
            style={{ animationDelay: "430ms" }}
          >
            <T k="home.tagline">
              Build an XI from thirty-five years of football history, then manage it through a full
              38-game season against the legends. One draw and perfection is gone for good.
            </T>
          </p>
        </div>

        {/* featured fixture: today's shared challenge, broadcast lower-third */}
        <div className="reveal w-full" style={{ animationDelay: "520ms" }}>
          <Link
            href="/daily"
            className="group block drop-shadow-[0_30px_50px_oklch(0.06_0.01_165/0.8)]"
          >
            <span className="flex items-center justify-between bg-grass px-5 py-2.5 font-poster text-sm uppercase tracking-[0.18em] text-pitch-900">
              <span>Liga do Dia</span>
              <span>
                <T k="home.oneAttempt">one attempt · today</T>
              </span>
            </span>
            <span className="bug-cut block bg-pitch-800 px-5 pt-6 pb-7">
              <span className="block font-poster text-[clamp(2.4rem,10vw,3.4rem)] uppercase leading-[0.92]">
                <T k="home.yourXi">Your XI</T> <span className="text-chalk-dim/60">v</span> History
              </span>
              <span className="mt-3 block text-sm leading-relaxed text-chalk-dim">
                <T k="home.vsHistory">Everyone gets the same dice today. Top the global table.</T>
              </span>
              <span className="mt-5 inline-flex min-h-12 items-center rounded-full bg-grass px-7 font-semibold text-pitch-900 transition-transform duration-300 group-hover:scale-[1.04]">
                <T k="home.kickoff">Kick off →</T>
              </span>
            </span>
          </Link>
          <ResumeCard />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-chalk-dim">
            <Link href="/play" className="font-semibold text-chalk underline-offset-4 hover:text-grass hover:underline">
              <T k="home.allModes">All game modes →</T>
            </Link>
            <span className="uppercase tracking-[0.16em]">
              <T k="home.trust">Free · no signup · plays in your browser</T>
            </span>
          </div>
        </div>
      </section>

      <section aria-label="The 38" className="mx-auto max-w-6xl px-5 pb-14 sm:px-8">
        <FloodlightRow />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-chalk-dim">
          <span>38 games. Every light a win. The floodlights stay on only while you never drop a point.</span>
          <ol className="flex items-center gap-2 font-semibold uppercase tracking-[0.14em]">
            <li>Champion</li>
            <li aria-hidden className="text-pitch-600">→</li>
            <li className="text-chalk">Invincible</li>
            <li aria-hidden className="text-pitch-600">→</li>
            <li className="text-gold">Perfect</li>
          </ol>
        </div>
        <HomeStats />
      </section>

      <MarqueeRow />

      <section className="mx-auto grid max-w-6xl gap-14 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div>
          <h2 className="font-poster text-5xl uppercase leading-[0.92] sm:text-6xl">Pick your night</h2>
          <ul className="mt-7 border-t border-pitch-600/70">
            {MODES.map(([href, name, copy]) => (
              <li key={href} className="border-b border-pitch-600/70">
                <Link href={href} className="group grid min-h-[76px] grid-cols-[1fr_auto] items-center gap-4 py-3">
                  <span>
                    <span className="block font-poster text-3xl uppercase transition-colors group-hover:text-grass">
                      {name}
                    </span>
                    <span className="text-sm text-chalk-dim">{copy}</span>
                  </span>
                  <span aria-hidden className="font-poster text-2xl text-grass transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-poster text-5xl uppercase leading-[0.92] sm:text-6xl">How it works</h2>
          <ol className="mt-7 border-t border-pitch-600/70">
            {(
              [
                ["01", "Roll the dice", "Every roll lands on a real club-season: six leagues, 1990 to today, four thousand squads."],
                ["02", "Draft and manage", "Pick one real player per roll. Build chemistry, choose a formation, set your mentality match by match."],
                ["03", "Chase 38-0", "Play the season game by game. Watch the table. Survive the boss fixtures. Hold your nerve."],
              ] as const
            ).map(([n, title, copy]) => (
              <li key={n} className="grid grid-cols-[3.5rem_1fr] gap-3 border-b border-pitch-600/70 py-5">
                <span className="font-poster text-3xl text-grass tnum">{n}</span>
                <span>
                  <span className="block font-display text-lg font-semibold">{title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-chalk-dim">{copy}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SupportPanel />
      </div>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_LD) }} />
        <h2 className="font-poster text-4xl uppercase leading-none">Questions, answered</h2>
        <div className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <h3 className="font-display text-base font-semibold text-chalk">{q}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-chalk-dim">{a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
