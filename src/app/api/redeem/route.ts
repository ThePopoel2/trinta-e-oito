import { NextResponse } from "next/server";
import { validateKey } from "@/lib/license";

/** Redeems a Founders Pass key. Two shapes:
 *  - gift keys "38-XXXXX-XXXXX-CCCC": offline checksum (pipeline/genkeys.mjs)
 *  - Lemon Squeezy license keys (UUID-style): activated against the public
 *    License API (no secret needed; LS is merchant of record). Activation
 *    consumes one seat, so keys cannot be shared infinitely. */
export async function POST(req: Request) {
  let key = "";
  try {
    const body = (await req.json()) as { key?: string };
    key = (body.key ?? "").trim();
  } catch {
    /* fall through to the empty-key error */
  }
  if (!key) return NextResponse.json({ valid: false, error: "No key provided." }, { status: 400 });

  // offline gift keys
  if (/^38-/i.test(key)) {
    return NextResponse.json(validateKey(key) ? { valid: true } : { valid: false, error: "That key does not check out." });
  }

  // Lemon Squeezy license keys
  try {
    const res = await fetch("https://api.lemonsqueezy.com/v1/licenses/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ license_key: key, instance_name: "38nil.app" }),
      cache: "no-store",
    });
    const data = (await res.json()) as { activated?: boolean; valid?: boolean; error?: string | null };
    if (data.activated || data.valid) return NextResponse.json({ valid: true });
    return NextResponse.json({ valid: false, error: data.error || "That key was not accepted." });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Could not reach the license server. Try again in a minute." },
      { status: 502 }
    );
  }
}
