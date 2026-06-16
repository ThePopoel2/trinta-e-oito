/** Map a player's fame to 1..99 rarity points: obscure scores high, famous low.
 *  `sl` = Wikipedia sitelinks (more sitelinks = more famous). When absent
 *  (curated squads, data gaps) fall back to a rating proxy so every valid
 *  answer still scores deterministically. */
export function rarityPoints(sl: number | undefined, ovr: number): number {
  if (sl != null && sl > 0) {
    const pts = Math.round(99 - 14 * Math.log2(sl + 1));
    return Math.max(5, Math.min(99, pts));
  }
  return Math.max(5, Math.min(60, Math.round(110 - ovr)));
}
