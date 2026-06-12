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
          Squads come from Wikidata: each league season&apos;s participants, each player&apos;s club
          memberships with dates, positions, birth dates, and — where recorded — appearances and
          goals per club stint. Text facts only: no images, crests, or kits. Licensed CC BY-SA from
          the Wikimedia community.
        </p>
      </Section>

      <Section title="The model, step by step">
        <p>
          <span className="font-semibold text-chalk">1 · Fame curve.</span> A player&apos;s base
          rating comes from how widely documented they are (the number of Wikipedia language
          editions covering them) on a logarithmic curve: 50 + 5.5·log₂(sitelinks), with a bonus
          beyond 64 editions. Fame tracks footballing weight surprisingly well across eras.
        </p>
        <p>
          <span className="font-semibold text-chalk">2 · League adjustment.</span> Each league-era
          carries a small offset so a mid-table star in a stronger league outrates one in a weaker
          league.
        </p>
        <p>
          <span className="font-semibold text-chalk">3 · Age at that season.</span> Ratings peak
          between 24 and 30 and taper on both sides, so a 19-year-old future legend is not yet his
          peak self, and a 35-year-old icon is past it.
        </p>
        <p>
          <span className="font-semibold text-chalk">4 · Stint performance.</span> Where Wikidata
          records appearances and goals for a player&apos;s spell at a club, fringe stints are
          penalized (few appearances per year) and prolific ones rewarded (goals per appearance,
          weighted by position). This is why a legend&apos;s forgotten half-season at the wrong club
          rates honestly low.
        </p>
        <p>
          <span className="font-semibold text-chalk">5 · Anchors.</span> About 150 all-time greats
          carry hand-set peak ratings (Messi 97, and so on) that bound their curve from above and
          below — the model fills in every season around those anchors.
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
          Ratings are opinions computed from public signals, not measurements. Year-precision
          transfer dates can bleed a player into a neighboring season at their old or new club.
          Side-specific positions (left vs right) are missing for many players, so the game offers
          the whole line where the data is silent. Wikidata coverage thins for early-90s squads of
          smaller clubs. Corrections are welcome — see{" "}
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
