import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About & privacy",
  description: "What 38-0 is, where its data comes from, and how player and visitor data is handled.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h2 className="font-display text-lg font-semibold text-chalk">{title}</h2>
      <div className="space-y-2.5 text-sm leading-relaxed text-chalk-dim">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-10 px-5 py-10">
      <header>
        <p className="chip-skew bg-grass text-pitch-900">
          <span>About 38-0</span>
        </p>
        <h1 className="mt-4 font-display text-3xl font-bold">A playable record book</h1>
        <p className="mt-2 max-w-xl text-chalk-dim">
          38-0 is a free football draft-and-simulation game. A dice lands on a real historic
          club-season; you draft one real player from that squad; you assemble an XI and manage it
          through a 38-game season. Thirty-eight wins, zero draws, zero losses is PERFECT.
        </p>
      </header>

      <Section title="Where the data comes from">
        <p>
          Squad and career facts (names, positions, club memberships, birth years) derive from{" "}
          <a className="text-grass underline-offset-2 hover:underline" href="https://www.wikidata.org">
            Wikidata
          </a>{" "}
          and{" "}
          <a className="text-grass underline-offset-2 hover:underline" href="https://www.wikipedia.org">
            Wikipedia
          </a>
          , used under the{" "}
          <a
            className="text-grass underline-offset-2 hover:underline"
            href="https://creativecommons.org/licenses/by-sa/4.0/"
          >
            CC BY-SA license
          </a>
          . Some marquee squads are hand-curated from public historical records.
        </p>
        <p>
          All ratings are original to 38-0: computed from public signals (notability, league
          strength, age in season) plus our own editorial judgment. They are not taken from any
          proprietary ratings database, and they are opinions, not facts.
        </p>
      </Section>

      <Section title="Player data and your rights (GDPR)">
        <p>
          The game database contains publicly available professional information about footballers:
          names, positions, club membership history, and birth years. No private, financial, or
          health data is held. We process this information on the basis of legitimate interest
          (Art. 6(1)(f) GDPR): historical and statistical reference about public sporting careers,
          the same category of information found in encyclopedias and sports almanacs.
        </p>
        <p>
          If you are (or represent) a listed player and want a correction, objection, or removal,
          requests under Articles 16, 17 and 21 GDPR are honored. A dedicated contact address for
          these requests will be published here.
        </p>
      </Section>

      <Section title="Visitor privacy">
        <p>
          No accounts, no advertising, no cross-site tracking, no cookies set by us. Your game
          results, streaks and career are stored only in your browser&apos;s local storage on your
          device; clearing site data removes them. We use Vercel Web Analytics, a cookieless,
          privacy-friendly counter of anonymous page views: no personal profiles, no identifiers
          stored on your device. The site is hosted on Vercel, which also processes technical
          request logs (such as IP addresses) to serve the site.
        </p>
      </Section>

      <Section title="Not affiliated">
        <p>
          38-0 is an independent fan project. It is not affiliated with, endorsed by, or sponsored
          by any club, league, federation, or player. Clubs and competitions are referred to by
          name only for historical identification. No photographs, crests, kits, or logos are used.
        </p>
      </Section>
    </div>
  );
}
