import { ImageResponse } from "next/og";

/** Ko-fi profile picture: the 38-0 mark on the pitch gradient (square, shown as a circle). */
export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: "linear-gradient(160deg, #1a3a26, #0a1810)",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 150, fontWeight: 800, letterSpacing: -4 }}>
          <span style={{ display: "flex", color: "#f2f5f3" }}>38</span>
          <span style={{ display: "flex", color: "#e7c544", margin: "0 4px" }}>–</span>
          <span style={{ display: "flex", color: "#f2f5f3" }}>0</span>
        </div>
      </div>
    ),
    { width: 400, height: 400 }
  );
}
