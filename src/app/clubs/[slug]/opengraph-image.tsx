import { ImageResponse } from "next/og";
import { aggregateStrength } from "@/engine";
import { clubsBySlug } from "@/lib/clubdata";
import { displayName } from "@/lib/displayName";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Club history in 38-0";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const seasons = clubsBySlug().get(slug) ?? [];
  const name = seasons.length ? seasons[seasons.length - 1].clubName : "38-0";
  const span = seasons.length ? `${seasons[0].seasonLabel} – ${seasons[seasons.length - 1].seasonLabel}` : "";
  const strongest = seasons.length
    ? seasons.reduce(
        (a, c) => {
          const s = aggregateStrength(c.players);
          const str = Math.round((s.att + s.def) / 2);
          return str > a.str ? { str, label: c.seasonLabel } : a;
        },
        { str: 0, label: "" }
      )
    : { str: 0, label: "" };
  const peak = new Map<string, number>();
  for (const cs of seasons) for (const p of cs.players) peak.set(p.name, Math.max(peak.get(p.name) ?? 0, p.rating.ovr));
  const legends = [...peak.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundImage: "linear-gradient(160deg, #15301f, #0b1a12)",
          color: "#f2f5f3",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 26, color: "#8fa59b", letterSpacing: 4 }}>CLUB HISTORY</div>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 800, color: "#34c98e" }}>38–0</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 86, fontWeight: 800, lineHeight: 1.05 }}>{name}</div>
          <div style={{ display: "flex", fontSize: 30, color: "#9eb3a8", marginTop: 14 }}>
            {seasons.length} squads · {span} · strongest {strongest.label} ({strongest.str})
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {legends.map(([player, ovr]) => (
              <div key={player} style={{ display: "flex", fontSize: 30, marginTop: 6 }}>
                <span style={{ display: "flex", color: "#e7c544", fontWeight: 700, width: 64 }}>{ovr}</span>
                <span style={{ display: "flex" }}>{displayName(player)}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#8fa59b" }}>every player draftable · 38nil.app</div>
        </div>
      </div>
    ),
    size
  );
}
