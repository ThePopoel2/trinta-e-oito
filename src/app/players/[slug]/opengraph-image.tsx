import { ImageResponse } from "next/og";
import { notablePlayers } from "@/lib/clubdata";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Player career in 38-0";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const career = notablePlayers().get(slug) ?? [];
  const name = career.length ? career[0].display : "38-0";
  const peak = career.length ? career.reduce((a, b) => (b.ovr >= a.ovr ? b : a)) : null;
  const clubs = [...new Set(career.map((s) => s.cs.clubName))];
  const span = career.length
    ? `${career[0].cs.seasonLabel} – ${career[career.length - 1].cs.seasonLabel}`
    : "";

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
          <div style={{ display: "flex", fontSize: 26, color: "#8fa59b", letterSpacing: 4 }}>CAREER RECORD</div>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 800, color: "#34c98e" }}>38–0</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 800, lineHeight: 1.05 }}>{name}</div>
          <div style={{ display: "flex", alignItems: "baseline", marginTop: 18 }}>
            <div style={{ display: "flex", fontSize: 96, fontWeight: 800, color: "#e7c544" }}>{peak?.ovr ?? ""}</div>
            <div style={{ display: "flex", fontSize: 30, color: "#9eb3a8", marginLeft: 22 }}>
              peak · {peak ? `${peak.cs.clubName} ${peak.cs.seasonLabel}` : ""}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 28, color: "#9eb3a8" }}>
            {career.length} seasons · {clubs.length} clubs · {span}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#8fa59b" }}>draft him · 38nil.app</div>
        </div>
      </div>
    ),
    size
  );
}
