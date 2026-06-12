import { fold } from "@/lib/fold";

/** URL slug for club names (shared by the SEO layer and the draft pool filter). */
export function clubSlug(name: string): string {
  return fold(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
