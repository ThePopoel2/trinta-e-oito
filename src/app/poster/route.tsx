import { ImageResponse } from "next/og";
import { aggregateStrength } from "@/engine";
import { allClubSeasons } from "@/lib/clubdata";

export const dynamic = "force-static";

/** A shareable, story-format poster: 25 great clubs, each at its strongest
 * season. Made for posting (r/soccer, r/dataisbeautiful, X) — the data is ours. */
export async function GET() {
  const all = allClubSeasons()
    .map((cs) => {
      const s = aggregateStrength(cs.players);
      return { cs, str: Math.round(((s.att + s.def) / 2) * 10) / 10 };
    })
    .sort((a, b) => b.str - a.str);
  const seen = new Set<string>();
  const ranked: typeof all = [];
  for (const r of all) {
    if (seen.has(r.cs.clubName)) continue;
    seen.add(r.cs.clubName);
    ranked.push(r);
    if (ranked.length === 25) break;
  }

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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 30, color: "#8fa59b", letterSpacing: 6 }}>1990 – 2026 · SIX LEAGUES</div>
            <div style={{ display: "flex", fontSize: 60, fontWeight: 800, marginTop: 6 }}>
              Every great club at its strongest
            </div>
          </div>
          <div style={{ display: "flex", flexShrink: 0, fontSize: 52, fontWeight: 800, color: "#34c98e", marginLeft: 24 }}>
            38-0
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 44, flexGrow: 1 }}>
          {ranked.map((r, i) => (
            <div
              key={r.cs.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 18px",
                backgroundColor: i % 2 === 0 ? "rgba(255,255,255,0.04)" : "transparent",
                borderRadius: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline" }}>
                <div style={{ display: "flex", width: 64, fontSize: 30, color: i < 3 ? "#e7c544" : "#8fa59b", fontWeight: 700 }}>
                  {i + 1}
                </div>
                <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>{r.cs.clubName}</div>
                <div style={{ display: "flex", fontSize: 28, color: "#9eb3a8", marginLeft: 18 }}>{r.cs.seasonLabel}</div>
              </div>
              <div style={{ display: "flex", fontSize: 34, fontWeight: 800, color: i < 3 ? "#e7c544" : "#34c98e" }}>
                {r.str}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#8fa59b", marginTop: 30 }}>
          <div style={{ display: "flex" }}>original ratings computed from open data · draft any of them</div>
          <div style={{ display: "flex", color: "#34c98e", fontWeight: 700 }}>38nil.app</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920 }
  );
}
