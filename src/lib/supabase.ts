import { createClient, SupabaseClient } from "@supabase/supabase-js";

/** Tolerate copy-paste extras: strip any path/trailing slash down to the origin. */
function normalizeUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    return new URL(raw.trim()).origin;
  } catch {
    return undefined;
  }
}

const url = normalizeUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

/** True only when both env vars are present. The whole app works without these;
 * the cloud leaderboard simply stays off until you add a Supabase project. */
export const supabaseEnabled = Boolean(url && anon);

export const supabase: SupabaseClient | null = supabaseEnabled
  ? createClient(url as string, anon as string, { auth: { persistSession: true } })
  : null;
