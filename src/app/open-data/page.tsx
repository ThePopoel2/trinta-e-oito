import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Open data: 4,248 rated historic club squads",
  description:
    "Download the 38-0 dataset: every big-five-league and J-League club-season 1990–2026 with computed attack, defence and overall ratings. CC BY-SA, free for analysis and visualization.",
  alternates: { canonical: "/open-data" },
};

const DATASET_LD = {
  "@context": "https://schema.org",
  "@type": "Dataset",
  name: "38-0 club-season ratings, 1990–2026",
  description:
    "4,248 club-seasons across the Premier League, La Liga, Serie A, Bundesliga, Ligue 1 and J1 League with computed attack, defence and overall ratings.",
  url: "https://38nil.app/open-data",
  license: "https://creativecommons.org/licenses/by-sa/4.0/",
  creator: { "@type": "Organization", name: "38-0", url: "https://38nil.app" },
  distribution: [
    {
      "@type": "DataDownload",
      encodingFormat: "application/json",
      contentUrl: "https://38nil.app/open-data/club-season-ratings.json",
    },
  ],
};

export default function OpenDataPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(DATASET_LD) }} />
      <p className="chip-skew bg-grass text-pitch-900">
        <span>Open data</span>
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold">4,248 rated club-seasons, downloadable</h1>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
        The aggregate layer of the 38-0 record book as one JSON file: every club-season from six
        leagues, 1990–2026, with computed attack, defence and overall ratings, final positions and
        squad sizes. Use it for visualizations, analysis, posts — anything, with attribution.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <a
          href="/open-data/club-season-ratings.json"
          download
          className="rounded-full bg-grass px-6 py-2.5 text-sm font-semibold text-pitch-900"
        >
          ⬇ club-season-ratings.json (~800 KB)
        </a>
        <Link
          href="/methodology"
          className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk"
        >
          How the ratings are computed
        </Link>
      </div>

      <section className="mt-8 space-y-3 text-sm leading-relaxed text-chalk-dim">
        <h2 className="font-display text-lg font-semibold text-grass">Terms, short version</h2>
        <p>
          License: <span className="text-chalk">CC BY-SA 4.0</span>. Attribute &quot;38nil.app&quot;
          with a link, and share derivatives under the same license. The underlying squad facts
          derive from Wikidata/Wikipedia (also CC BY-SA). Ratings are computed opinions, not
          measurements.
        </p>
        <h2 className="font-display text-lg font-semibold text-grass">Schema</h2>
        <p className="font-mono text-xs leading-relaxed">
          {`{ club, season, league, finalPosition, rating, attack, defence, squadSize }`}
        </p>
      </section>
    </div>
  );
}
