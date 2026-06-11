import { DraftState, Position, WinTier } from "@/engine";
import { flagOf } from "@/lib/flags";

const TIER_COLOR: Record<WinTier, string> = {
  PERFECT: "#E8B931",
  INVINCIBLE: "#F4F6F5",
  CHAMPION: "#19A974",
  NONE: "#8FA59B",
};

const LINE_Y: Record<Position, number> = { GK: 0.9, DEF: 0.69, MID: 0.45, FWD: 0.2 };
const LINE_ORDER: Position[] = ["GK", "DEF", "MID", "FWD"];

export interface ShareCardInput {
  draft: DraftState;
  clubName: string;
  c1: string;
  tier: WinTier;
  tierLabel: string;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  prestige: number;
  grid: string; // 38-char W/D/L
  dateLabel: string;
}

/** Renders the season result as a 1080x1350 PNG (returns null when canvas is unavailable). */
export async function buildShareCard(input: ShareCardInput): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#142a1f");
  bg.addColorStop(1, "#0b1a12");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // header (badge dot in the club's primary color)
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = input.c1;
  ctx.beginPath();
  ctx.arc(86, 78, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(244, 246, 245, 0.5)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#F4F6F5";
  ctx.font = "700 52px system-ui, sans-serif";
  ctx.fillText(input.clubName.slice(0, 22), 130, 96);
  ctx.fillStyle = "#8FA59B";
  ctx.font = "400 28px system-ui, sans-serif";
  ctx.fillText(`${input.draft.formation.name} · ${input.dateLabel}`, 130, 140);
  ctx.textAlign = "right";
  ctx.fillStyle = "#19A974";
  ctx.font = "800 44px system-ui, sans-serif";
  ctx.fillText("38-0", W - 64, 96);
  ctx.textAlign = "left";

  // tier + record
  ctx.textAlign = "center";
  ctx.fillStyle = TIER_COLOR[input.tier];
  ctx.font = "800 108px system-ui, sans-serif";
  ctx.fillText(input.tierLabel, W / 2, 286);
  ctx.fillStyle = "#C9D4CE";
  ctx.font = "600 38px system-ui, sans-serif";
  ctx.fillText(`${input.won}W · ${input.drawn}D · ${input.lost}L  —  ${input.points} pts`, W / 2, 348);
  ctx.textAlign = "left";

  // pitch
  const px = 70;
  const py = 400;
  const pw = W - 2 * px;
  const ph = 740;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 28);
  ctx.clip();
  ctx.fillStyle = "#16301f";
  ctx.fillRect(px, py, pw, ph);
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = "rgba(80, 160, 110, 0.06)";
    ctx.fillRect(px, py + (ph / 8) * i, pw, ph / 8);
  }
  ctx.strokeStyle = "rgba(140, 220, 170, 0.18)";
  ctx.lineWidth = 3;
  ctx.strokeRect(px + 20, py + 20, pw - 40, ph - 40);
  ctx.beginPath();
  ctx.moveTo(px + 20, py + ph / 2);
  ctx.lineTo(px + pw - 20, py + ph / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px + pw / 2, py + ph / 2, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(px + pw / 2 - 130, py + 20, 260, 100);
  ctx.strokeRect(px + pw / 2 - 130, py + ph - 120, 260, 100);
  ctx.restore();
  ctx.strokeStyle = "rgba(140, 220, 170, 0.25)";
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 28);
  ctx.stroke();

  // players at their slots
  const byId = new Map(input.draft.picks.map((p) => [p.slotId, p]));
  for (const cat of LINE_ORDER) {
    const slots = input.draft.formation.slots.filter((s) => s.category === cat);
    slots.forEach((slot, i) => {
      const x = px + ((i + 1) / (slots.length + 1)) * pw;
      const y = py + LINE_Y[cat] * ph;
      const pick = byId.get(slot.id);
      if (!pick) return;
      const last = pick.player.name.split(" ").slice(-1)[0];
      const flag = flagOf(pick.player.nationality);
      const label = `${flag ? flag + " " : ""}${last}`;
      ctx.font = "700 27px system-ui, sans-serif";
      const tw = Math.max(150, ctx.measureText(label).width + 70);
      ctx.fillStyle = "rgba(10, 24, 16, 0.92)";
      ctx.strokeStyle = "rgba(25, 169, 116, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, y - 30, tw, 60, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F4F6F5";
      ctx.textAlign = "left";
      ctx.fillText(label, x - tw / 2 + 16, y + 9);
      ctx.textAlign = "right";
      ctx.fillStyle = pick.player.rating.ovr >= 90 ? "#E8B931" : "#19A974";
      ctx.font = "800 27px system-ui, sans-serif";
      ctx.fillText(String(pick.player.rating.ovr), x + tw / 2 - 14, y + 9);
      ctx.textAlign = "left";
    });
  }

  // 38-game strip
  const gy = py + ph + 44;
  const cell = (W - 2 * px - 37 * 6) / 38;
  for (let i = 0; i < 38; i++) {
    const r = input.grid[i];
    ctx.fillStyle = r === "W" ? "#19A974" : r === "D" ? "#D9A741" : r === "L" ? "#E5484D" : "#23362c";
    ctx.beginPath();
    ctx.roundRect(px + i * (cell + 6), gy, cell, cell, 4);
    ctx.fill();
  }

  // footer
  ctx.fillStyle = "#E8B931";
  ctx.font = "800 40px system-ui, sans-serif";
  ctx.fillText(`+${input.prestige.toLocaleString()} prestige`, px, H - 64);
  ctx.textAlign = "right";
  ctx.fillStyle = "#8FA59B";
  ctx.font = "600 34px system-ui, sans-serif";
  ctx.fillText("play at 38nil.app", W - px, H - 64);
  ctx.textAlign = "left";

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

/** Share the card via the native sheet when possible, otherwise download it. */
export async function shareCard(input: ShareCardInput): Promise<void> {
  const blob = await buildShareCard(input);
  if (!blob) return;
  const file = new File([blob], "38-0-season.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "38-0", text: `My 38-0 season — ${input.tierLabel}` });
      return;
    } catch {
      /* user cancelled the sheet -> fall through to download */
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "38-0-season.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
