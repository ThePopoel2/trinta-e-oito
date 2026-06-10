import { WinTier } from "@/engine";

/** A finished run, compressed into a URL so a friend can replay the same dice. */
export interface ChallengePayload {
  v: 1;
  seed: string;
  budget: number | null;
  name: string; // challenger's club name
  att: number;
  def: number;
  tier: WinTier;
  points: number;
  prestige: number;
  n: number; // opponent-bank size at share time (data-version canary)
}

function toB64Url(s: string): string {
  const b64 = typeof window === "undefined" ? Buffer.from(s, "utf8").toString("base64") : btoa(unescape(encodeURIComponent(s)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  return typeof window === "undefined"
    ? Buffer.from(b64, "base64").toString("utf8")
    : decodeURIComponent(escape(atob(b64)));
}

export function encodeChallenge(p: ChallengePayload): string {
  return toB64Url(JSON.stringify(p));
}

export function decodeChallenge(raw: string): ChallengePayload | null {
  try {
    const p = JSON.parse(fromB64Url(raw)) as ChallengePayload;
    if (p.v !== 1 || typeof p.seed !== "string" || !p.seed) return null;
    if (typeof p.att !== "number" || typeof p.def !== "number" || typeof p.prestige !== "number") return null;
    return p;
  } catch {
    return null;
  }
}
