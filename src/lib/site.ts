/** Canonical site identity. Metadata, OG, sitemap and share texts all follow it. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://38nil.app";
export const SITE_NAME = "38-0";

/** Ko-fi support link. Set the default below (or NEXT_PUBLIC_TIP_URL in Vercel)
 * to your ko-fi.com/<name> page; every support button activates the moment it
 * is non-empty. Empty string keeps the buttons hidden. */
export const TIP_URL = process.env.NEXT_PUBLIC_TIP_URL ?? "https://ko-fi.com/38nilapp";
