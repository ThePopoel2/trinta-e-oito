import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "38-0: draft from football history, survive 38 games, go perfect";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0c2018",
          backgroundImage: "radial-gradient(80% 60% at 50% 0%, rgba(46,106,79,0.55), transparent 70%)",
          color: "#f2f6f3",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 210, fontWeight: 800, letterSpacing: "-10px" }}>
          <span>38</span>
          <span style={{ color: "#e3b341", margin: "0 10px" }}>–</span>
          <span>0</span>
        </div>
        <div style={{ display: "flex", fontSize: 34, color: "#9fc2ae", marginTop: 4 }}>
          Draft from 35 years of football history. Survive 38 games. Go perfect.
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 44, fontSize: 26, color: "#9fc2ae" }}>
          <span>CHAMPION</span>
          <span style={{ color: "#3a5a48" }}>→</span>
          <span style={{ color: "#f2f6f3" }}>INVINCIBLE</span>
          <span style={{ color: "#3a5a48" }}>→</span>
          <span style={{ color: "#e3b341" }}>PERFECT</span>
        </div>
      </div>
    ),
    size
  );
}
