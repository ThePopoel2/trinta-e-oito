import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export function generateStaticParams() {
  return [{ size: "192" }, { size: "512" }];
}

export async function GET(_req: Request, ctx: { params: Promise<{ size: string }> }) {
  const { size } = await ctx.params;
  const s = Math.min(1024, Math.max(16, Number(size) || 192));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0c2018",
          color: "#34d399",
          fontSize: s * 0.5,
          fontWeight: 800,
          borderRadius: s * 0.18,
        }}
      >
        38
      </div>
    ),
    { width: s, height: s }
  );
}
