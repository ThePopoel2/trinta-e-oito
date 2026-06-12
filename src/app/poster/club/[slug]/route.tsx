import { ImageResponse } from "next/og";
import { aggregateStrength } from "@/engine";
import { clubsBySlug } from "@/lib/clubdata";
import { displayName } from "@/lib/displayName";

/** Per-club poster: a club's strongest squads, sized for its subreddit. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const seasons = clubsBySlug().get(slug);
  if (!seasons) return new Response("not found", { status: 404 });
  const name = seasons[seasons.length - 1].clubName;

  const ranked = seasons
    .map((cs) => {
      const s = aggregateStrength(cs.players);
      const best = [...cs.players].sort((a, b) => b.rating.ovr - a.rating.ovr)[0];
      return { cs, str: Math.round(((s.att + s.def) / 2) * 10) / 10, best };
    })
    .sort((a, b) => b.str - a.str)
    .slice(0, 12);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "64px 72px",
          backgroundImage: "linear-gradient(165deg, #16321f, #0a1810)",
          color: "#f2f5f3",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 28, color: "#8fa59b", letterSpacing: 6 }}>
              1990 – 2026 · BY THE NUMBERS
            </div>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800, color: "#34c98e" }}>38-0</div>
          </div>
          <div style={{ display: "flex", fontSize: 58, fontWeight: 800, marginTop: 6 }}>
            {name}: the strongest squads
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 40, flexGrow: 1 }}>
          {ranked.map((r, i) => (
            <div
              key={r.cs.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 18px",
                backgroundColor: i % 2 === 0 ? "rgba(255,255,255,0.04)" : "transparent",
                borderRadius: 10,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", alignItems: "baseline" }}>
                  <div style={{ display: "flex", width: 58, fontSize: 30, color: i < 3 ? "#e7c544" : "#8fa59b", fontWeight: 700 }}>
                    {i + 1}
                  </div>
                  <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>{r.cs.seasonLabel}</div>
                </div>
                <div style={{ display: "flex", fontSize: 24, color: "#9eb3a8", marginLeft: 58 }}>
                  best player: {displayName(r.best.name)} ({r.best.rating.ovr})
                </div>
              </div>
              <div style={{ display: "flex", fontSize: 38, fontWeight: 800, color: i < 3 ? "#e7c544" : "#34c98e" }}>
                {r.str}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#8fa59b", marginTop: 28 }}>
          <div style={{ display: "flex" }}>original ratings from open data · draft any of these squads</div>
          <div style={{ display: "flex", color: "#34c98e", fontWeight: 700 }}>38nil.app</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1620 }
  );
}
