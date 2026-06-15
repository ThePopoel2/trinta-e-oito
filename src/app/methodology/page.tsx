import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How the ratings work",
  description:
    "The full methodology behind 38-0's player ratings: open data sources, the fame curve, league and age adjustments, per-stint performance, anchors, and the honest limits.",
  alternates: { canonical: "/methodology" },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-lg font-semibold text-grass">{title}</h2>
      <div className="mt-2 space-y-3 text-sm leading-relaxed text-chalk-dim">{children}</div>
    </section>
  );
}

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <p className="chip-skew bg-grass text-pitch-900">
        <span>Methodology</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">How the ratings work</h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        Every rating in 38-0 is computed from public, open data. Nothing is copied from any
        commercial game or data provider. This page is the whole recipe.
      </p>

      <Section title="The data">
        <p>
          Three open, legal sources, no scraping of restricted sites. Squads and memberships come
          from Wikidata. Per-season appearances, goals and (for keepers) clean sheets are parsed
          from the &quot;career statistics&quot; tables on each player&apos;s Wikipedia article via
          the official MediaWiki API. Team defensive records (clean sheets, goals conceded, final
          table position) for the big-five leagues from 1993 come from football-data.co.uk. Text
          facts only: no images, crests, or kits. Wikidata/Wikipedia content is CC BY-SA.
        </p>
      </Section>

      <Section title="The model: performance first">
        <p>
          A player&apos;s rating reflects how good they actually were <em>that season</em>, not how
          famous they are. For each season we combine three signals, weighted by position:
        </p>
        <p>
          <span className="font-semibold text-chalk">1 · Availability.</span> What share of the
          season&apos;s games the player started. A regular starter outranks a fringe squad player.
        </p>
        <p>
          <span className="font-semibold text-chalk">2 · Output.</span> Goals and assists per
          appearance for attackers and midfielders, benchmarked by position; clean-sheet rate for
          goalkeepers. A forward is judged on production, a keeper on shutouts.
        </p>
        <p>
          <span className="font-semibold text-chalk">3 · Team quality.</span> For defenders and
          keepers, who do not score, the club&apos;s actual defensive record that season (clean
          sheets and goals conceded) plus its league finish. A regular on a title-winning defence
          rates high on real evidence.
        </p>
        <p>
          Position matters: forwards lean on output, defenders and holding midfielders on
          availability and team defence, attacking midfielders on output. Age-at-season (peak 24-30)
          and a small cross-league adjustment apply on top.
        </p>
        <p>
          <span className="font-semibold text-chalk">Fame is the last resort.</span> The old model
          rated everyone primarily by how widely documented they were. Now that number (Wikipedia
          language editions) is used <em>only</em> as a fallback when a player has no stats at all,
          so obscure players are not left blank. Around 150 all-time greats also carry a hand-set
          peak rating that lifts them toward it in seasons they played regularly, and caps a genuine
          off or fringe season below it.
        </p>
      </Section>

      <Section title="Team strength and the match engine">
        <p>
          An XI becomes two numbers: attack (forwards weigh most, then midfield, then defence) and
          defence (goalkeeper and back line weigh most). Chemistry — the share of player pairs that
          link by club, nation, or era — multiplies both by up to 6%.
        </p>
        <p>
          Matches are simulated with a Dixon-Coles double-Poisson model, the standard in football
          analytics: expected goals scale exponentially with the attack-vs-defence gap, home
          advantage is worth about a third more goals, and a correction term keeps low-scoring draws
          realistic. Every match is drawn from a seeded random stream, which is why any season can
          be replayed identically from its seed — the &quot;verify fairness&quot; button does
          exactly that.
        </p>
      </Section>

      <Section title="The honest limits">
        <p>
          Ratings are opinions computed from public signals, not measurements. We use only stats that
          were actually recorded across the whole era: appearances, goals, assists, clean sheets,
          team defensive records. Per-player tackles, dribbles, passing and expected goals do not
          exist for most of football history (they were only collected from around 2017, and only
          behind paid or restricted sources), so we do not fake them. This makes outfield defenders
          and holding midfielders coarser than forwards and keepers.
        </p>
        <p>
          Where a player&apos;s Wikipedia table has no row for a season, the rating falls back to
          their club spell, then to fame. Year-precision transfer dates can bleed a player into a
          neighbouring season at their old or new club. football-data.co.uk covers the big five from
          1993, so the J-League and the early 1990s lean on availability alone for defenders.
          Corrections are welcome — see{" "}
          <Link href="/about" className="text-grass underline-offset-2 hover:underline">
            about &amp; contact
          </Link>
          .
        </p>
      </Section>

      <Section title="Use the data">
        <p>
          The aggregate squad ratings are published as an open dataset on the{" "}
          <Link href="/open-data" className="text-grass underline-offset-2 hover:underline">
            open data page
          </Link>{" "}
          (CC BY-SA, attribution: 38nil.app).
        </p>
      </Section>
    </div>
  );
}
