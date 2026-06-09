const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));

// League strength nudge (cross-league fairness; J1 discounted vs big-5).
export const LEAGUE_ADJ = {
  "Premier League": 1,
  "La Liga": 1,
  "Serie A": 0,
  Bundesliga: 0,
  "Ligue 1": -1,
  "J1 League": -5,
};

/**
 * Stat-less baseline OVR from a fame proxy: number of Wikipedia language editions
 * (sitelinks) the player has. More-covered players are, on average, better. This is
 * era-robust (it does not depend on modern stats) and clearly approximate.
 */
export function ratingFromSitelinks(sitelinks, league) {
  const s = Math.max(1, sitelinks || 0);
  // Wider spread, lower floor so squad fringe sits low and only true stars climb:
  // s=3->57, 8->65, 15->69, 30->75, 60->81, 120->86, 250->92 (Messi-tier).
  const base = 48 + 5.5 * Math.log2(s);
  return clamp(base + (LEAGUE_ADJ[league] ?? 0), 48, 93);
}

export function deriveAttDef(pos, ovr) {
  const c = (v) => clamp(v, 5, 99);
  switch (pos) {
    case "GK":
      return { att: 20, def: c(ovr) };
    case "DEF":
      return { att: c(ovr - 20), def: c(ovr) };
    case "MID":
      return { att: c(ovr - 3), def: c(ovr - 8) };
    case "FWD":
      return { att: c(ovr), def: c(ovr - 26) };
    default:
      return { att: c(ovr - 5), def: c(ovr - 5) };
  }
}
