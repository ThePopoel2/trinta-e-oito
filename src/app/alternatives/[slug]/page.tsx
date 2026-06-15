import type { Metadata } from "next";
import Link from "next/link";
import { COMPETITORS, competitorBySlug } from "@/lib/competitors";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return COMPETITORS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = competitorBySlug(slug);
  if (!c) return {};
  return {
    title: `Free ${c.name} alternative: play 38-0 in your browser`,
    description: `Looking for a free, browser-based alternative to ${c.name}? 38-0 lets you draft real historic squads and chase a perfect 38-0 season at no cost. Honest comparison inside.`,
    alternates: { canonical: `/alternatives/${slug}` },
  };
}

export default async function AlternativePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = competitorBySlug(slug);
  if (!c) return null;

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "38-0", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Alternatives", item: `${SITE_URL}/alternatives` },
      { "@type": "ListItem", position: 3, name: c.name, item: `${SITE_URL}/alternatives/${slug}` },
    ],
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />

      <nav className="text-[11px] text-chalk-dim/70">
        <Link href="/" className="hover:text-chalk">38-0</Link>
        <span className="mx-1.5">/</span>
        <Link href="/alternatives" className="hover:text-chalk">Alternatives</Link>
      </nav>
      <h1 className="mt-2 font-display text-3xl font-bold">A free {c.name} alternative</h1>
      <p className="mt-3 text-sm leading-relaxed text-chalk-dim">{c.tagline}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/draft" className="rounded-full bg-grass px-6 py-2.5 text-sm font-semibold text-pitch-900">
          Play 38-0 free →
        </Link>
        <Link href="/daily" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">
          Try today&apos;s challenge
        </Link>
      </div>

      <h2 className="mt-10 font-display text-lg font-semibold">At a glance</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-pitch-600/50">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-pitch-850 text-left text-[10px] uppercase tracking-wider text-chalk-dim">
              <th className="px-3 py-2"> </th>
              <th className="py-2">{c.name}</th>
              <th className="px-3 py-2 text-grass">38-0</th>
            </tr>
          </thead>
          <tbody>
            {c.table.map((r) => (
              <tr key={r.row} className="border-t border-pitch-700/40">
                <td className="px-3 py-2 text-chalk-dim">{r.row}</td>
                <td className="py-2">{r.them}</td>
                <td className="px-3 py-2 font-medium text-chalk">{r.us}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="font-display text-sm font-semibold text-chalk">Where {c.name} wins</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-chalk-dim">
            {c.theirStrengths.map((s) => (
              <li key={s}>+ {s}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-sm font-semibold text-grass">Where 38-0 wins</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-chalk-dim">
            {c.ourStrengths.map((s) => (
              <li key={s}>+ {s}</li>
            ))}
          </ul>
        </div>
      </div>

      <h2 className="mt-8 font-display text-lg font-semibold">Which should you play?</h2>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">{c.whoThem}</p>
      <p className="mt-2 text-sm leading-relaxed text-chalk-dim">{c.whoUs}</p>

      <h2 className="mt-8 font-display text-lg font-semibold">Questions</h2>
      <div className="mt-3 space-y-4">
        {c.faq.map((f) => (
          <div key={f.q}>
            <h3 className="font-display text-sm font-semibold text-grass">{f.q}</h3>
            <p className="mt-1 text-sm leading-relaxed text-chalk-dim">{f.a}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-grass/30 bg-grass/5 p-5 text-center">
        <p className="font-display font-semibold">Free, in your browser, right now.</p>
        <Link href="/draft" className="mt-3 inline-block rounded-full bg-grass px-7 py-2.5 text-sm font-semibold text-pitch-900">
          Draft your XI →
        </Link>
      </div>

      <p className="mt-8 text-xs text-chalk-dim/60">
        38-0 is an independent project and is not affiliated with, endorsed by, or sponsored by {c.name}
        {c.makers ? ` or ${c.makers}` : ""}. Names are used for factual comparison only.
      </p>

      <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-chalk-dim/70">
        <span>More:</span>
        {COMPETITORS.filter((o) => o.slug !== slug).map((o) => (
          <Link key={o.slug} href={`/alternatives/${o.slug}`} className="hover:text-chalk">
            {o.name} alternative
          </Link>
        ))}
      </div>
    </div>
  );
}
