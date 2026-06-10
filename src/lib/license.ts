/**
 * Offline license keys for the Founders Pass (format: 38-XXXXX-XXXXX-CCCC).
 * The checksum is verifiable client-side; this is honor-system protection for a
 * 2.99 cosmetic unlock, not DRM. Server-side entitlements come with Supabase.
 * Keep SALT in sync with pipeline/genkeys.mjs.
 */
const SALT = "trinta-38-0-founders-v1";

export function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function checksum(body: string): string {
  return fnv1a(body + SALT).toString(16).padStart(8, "0").slice(0, 4).toUpperCase();
}

export function validateKey(raw: string): boolean {
  const k = raw.trim().toUpperCase();
  const m = k.match(/^38-([A-Z2-9]{5})-([A-Z2-9]{5})-([0-9A-F]{4})$/);
  if (!m) return false;
  return checksum(`${m[1]}-${m[2]}`) === m[3];
}
