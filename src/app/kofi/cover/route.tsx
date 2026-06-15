import { ImageResponse } from "next/og";

/** Ko-fi cover banner: wordmark + the one-line pitch. */
export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 90px",
          backgroundImage: "linear-gradient(150deg, #1a3a26, #0a1810)",
          color: "#f2f5f3",
          fontFamily: "sans-serif",
        }}
      >
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage:
              "repeating-linear-gradient(180deg, transparent 0, transparent 70px, rgba(120,200,150,0.05) 70px, rgba(120,200,150,0.05) 140px)",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", fontSize: 120, fontWeight: 800, letterSpacing: -4 }}>
          <span style={{ display: "flex" }}>38</span>
          <span style={{ display: "flex", color: "#e7c544", margin: "0 6px" }}>–</span>
          <span style={{ display: "flex" }}>0</span>
        </div>
        <div style={{ display: "flex", fontSize: 38, color: "#9eb3a8", marginTop: 8 }}>
          A free football game. Draft from history, chase a perfect season.
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#34c98e", fontWeight: 700, marginTop: 22 }}>38nil.app</div>
      </div>
    ),
    { width: 1280, height: 480 }
  );
}
