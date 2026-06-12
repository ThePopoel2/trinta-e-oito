import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Daily-challenge feed: aggregators and readers pick this up on their own. */
export async function GET() {
  const days: string[] = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }

  const items = days
    .map(
      (day) => `
  <item>
    <title>${esc(`Liga do Dia ${day} — the shared daily challenge`)}</title>
    <link>${SITE_URL}/daily</link>
    <guid isPermaLink="false">liga-do-dia-${day}</guid>
    <pubDate>${new Date(`${day}T06:00:00Z`).toUTCString()}</pubDate>
    <description>${esc(
      `Everyone in the world gets the same dice on ${day}. Draft an XI from real historic squads, play the 38-game season, top the global table. Plus: Guess the XI and Liar's XI dailies.`
    )}</description>
  </item>`
    )
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>38-0 · daily football challenges</title>
  <link>${SITE_URL}</link>
  <description>Free daily football challenges built on 4,200 real historic squads: draft, manage, chase the perfect season.</description>
  <language>en</language>${items}
</channel>
</rss>`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
