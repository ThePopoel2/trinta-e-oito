const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));

/** 0..1 share of a full league season the player started. */
export function availability(apps, leagueGames) {
  if (!apps || !leagueGames || apps < 0) return 0;
  return Math.min(1, apps / leagueGames);
}

const KEEPER_ELITE_CS_RATE = 0.5; // clean sheets per game that count as elite

/** 0..1 keeper quality from clean-sheet rate. Prefers the player's own clean
 * sheets; falls back to the team's clean-sheet rate when the player figure is
 * missing. apps gates the team fallback (a backup does not get the team credit). */
export function keeperScore(playerCleanSheets, apps, teamCleanSheetRate) {
  if (playerCleanSheets != null && apps > 0) {
    return Math.min(1, playerCleanSheets / apps / KEEPER_ELITE_CS_RATE);
  }
  if (teamCleanSheetRate != null) {
    return Math.min(1, teamCleanSheetRate / KEEPER_ELITE_CS_RATE);
  }
  return 0;
}

/** 0..1 team quality. Blends clean-sheet rate, goals conceded (inverted), and
 * table position. Neutral 0.5 when no data (so missing data neither helps nor
 * hurts). */
export function teamQuality(position, defense) {
  if (!defense) return 0.5;
  const cs = Math.min(1, (defense.cleanSheetRate ?? 0) / 0.5);
  const gc = Math.max(0, 1 - (defense.goalsConcededPerGame ?? 1.4) / 2.0);
  let pos = 0.5;
  if (defense.tablePosition && defense.tableSize) {
    pos = 1 - (defense.tablePosition - 1) / (defense.tableSize - 1);
  }
  return Math.max(0, Math.min(1, 0.4 * cs + 0.3 * gc + 0.3 * pos));
}

// Goals+assists per appearance that count as an "elite" season, by position.
const OUTPUT_ELITE = { FWD: 0.9, MID: 0.55, DEF: 0.4, GK: 1 };

/** 0..1 attacking output, benchmarked by position. Defenders get a gentle
 * scale so a scoring full-back is a small bonus, not a striker. */
export function outputScore(position, goals, assists, apps) {
  if (!apps || apps <= 0) return 0;
  const ga = (goals || 0) + (assists || 0);
  const perApp = ga / apps;
  const elite = OUTPUT_ELITE[position] ?? 1;
  const raw = Math.min(1, perApp / elite);
  return position === "DEF" ? raw * 0.5 : raw;
}

// League strength nudge (cross-league fairness; J1 discounted vs big-5).
export const LEAGUE_ADJ = {
  "Premier League": 1,
  "La Liga": 1,
  "Serie A": 0,
  Bundesliga: 0,
  "Ligue 1": -1,
  "J1 League": -3,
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

/** Age-at-season adjustment: peak 24-30, penalise the young and the old.
 * This is the open-data "form" proxy (per-season appearances are not available),
 * and it fixes career-fame artefacts like a 16-year-old Messi rated in the 90s. */
export function ageAdj(age) {
  if (age == null || Number.isNaN(age)) return 0;
  if (age >= 24 && age <= 30) return 0;
  if (age < 24) return Math.max(-12, (age - 24) * 2); // 23:-2 20:-8 18:-12
  return Math.max(-12, (30 - age) * 1.5); // 31:-1.5 34:-6 37:-10.5
}

/** Full rating: fame (sitelinks) + league strength + age-at-season.
 * Stretched top end (extra slope past s=64) so recognizable players reach the
 * high 80s / low 90s instead of compressing at 83; floor lifted so the median
 * sits ~73. True icons are anchored separately (stars.mjs). */
export function ratingFor(sitelinks, league, age) {
  const s = Math.max(1, sitelinks || 0);
  const l2 = Math.log2(s);
  const base = 50 + 5.5 * l2 + Math.max(0, l2 - 6) * 2.2 + (LEAGUE_ADJ[league] ?? 0);
  return clamp(base + ageAdj(age), 50, 94);
}

/**
 * Season-authenticity from the player's actual record AT THIS CLUB
 * (Wikidata per-stint appearances/goals). A fringe stint craters the rating
 * regardless of career fame; a prolific stint earns it.
 * Returns 0 when the stint carries no data (graceful degradation).
 */
export function stintAdj(stint, pos) {
  if (!stint || stint.apps === null || stint.apps === undefined) return 0;
  const startY = Number(stint.start.slice(0, 4));
  const endY = stint.end ? Number(stint.end.slice(0, 4)) : startY + 1;
  const years = Math.min(20, Math.max(0.6, endY - startY || 1));
  const apy = stint.apps / years;

  let adj = 0;
  if (apy < 8) adj -= 12;
  else if (apy < 14) adj -= 8;
  else if (apy < 20) adj -= 4;
  else if (apy < 26) adj -= 1;
  else if (apy >= 32) adj += 1;

  // never established at the club at all
  if (stint.apps < 15 && years <= 1.6) adj -= 4;

  // scoring rate, only on a meaningful sample
  if (stint.goals !== null && stint.goals !== undefined && stint.apps >= 15) {
    const gpa = stint.goals / stint.apps;
    if (pos === "FWD") {
      if (gpa >= 0.6) adj += 5;
      else if (gpa >= 0.45) adj += 3;
      else if (gpa >= 0.3) adj += 1;
      else if (gpa < 0.15) adj -= 3;
    } else if (pos === "MID") {
      if (gpa >= 0.35) adj += 4;
      else if (gpa >= 0.2) adj += 2;
      else if (gpa >= 0.12) adj += 1;
    } else if (pos === "DEF" && gpa >= 0.1) {
      adj += 1;
    }
  }
  return adj;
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

// Per-position weights for the 0..1 quality blend (availability / performance / team).
const POS_WEIGHTS = {
  FWD: { a: 0.25, p: 0.60, t: 0.15 },
  MID: { a: 0.35, p: 0.45, t: 0.20 },     // generic central midfielder
  MID_DEF: { a: 0.45, p: 0.15, t: 0.40 }, // holding / defensive mid -> rated like a defender
  MID_ATT: { a: 0.28, p: 0.57, t: 0.15 }, // attacking mid / winger -> output-led
  DEF: { a: 0.45, p: 0.10, t: 0.45 },
  GK:  { a: 0.40, p: 0.60, t: 0.00 },
};
const ANCHOR_GAP = 3;  // an anchored great who was a regular lands within this of their peak

/** Choose the weight bucket from coarse position + fine role codes (e.g. "CDM",
 * "ST/RW", "CB"). Only midfield splits; everyone else uses their coarse position. */
export function weightKey(position, role) {
  if (position !== "MID") return position;
  const codes = (role || "").toUpperCase().split(/[^A-Z]+/).filter(Boolean);
  const has = (c) => codes.includes(c);
  if (has("CDM") || has("DM")) return "MID_DEF";
  if (has("CAM") || has("AM") || has("LW") || has("RW") || has("LM") || has("RM") || has("W")) return "MID_ATT";
  return "MID";
}
const FLOOR = 52;   // OVR at quality 0
const RANGE = 45;   // OVR span across quality 0..1

function perf(position, s) {
  if (position === "GK") return keeperScore(s.cleanSheets, s.apps, s.teamCleanSheetRate);
  return outputScore(position, s.goals, s.assists, s.apps);
}

/** The full season-authentic rating. Tiers: season > stint > fame. League
 * adjustment is applied exactly once (the fame base here is league-adj-free). */
export function rateSeason(input) {
  const { position, role, age, league, sitelinks, leagueGames, season, stint, defense, peak } = input;
  const wk = weightKey(position, role);
  const w = POS_WEIGHTS[wk] ?? POS_WEIGHTS.MID;
  let ovr;
  let tier;
  let A = 0; // availability that season (drives the anchor-floor decision)

  if (season) {
    tier = "season";
    A = availability(season.apps, leagueGames);
    const P = perf(position, { ...season, teamCleanSheetRate: defense?.cleanSheetRate ?? null });
    const T = teamQuality(position, defense);
    const Q = w.a * A + w.p * P + w.t * T;
    ovr = FLOOR + Q * RANGE;
  } else if (stint) {
    tier = "stint";
    A = availability(stint.apps / Math.max(1, stint.years), leagueGames);
    const P = outputScore(position, stint.goals, null, Math.max(1, stint.apps));
    const T = teamQuality(position, defense);
    const Q = 0.8 * (w.a * A + w.p * P + w.t * T) + 0.2 * 0.5;
    ovr = FLOOR + Q * RANGE;
  } else {
    tier = "fame";
    // league-adj-free fame base; the shared LEAGUE_ADJ below applies it once
    const sl = Math.max(1, sitelinks || 0);
    ovr = clamp(48 + 5.5 * Math.log2(sl), 48, 93);
  }

  ovr += ageAdj(age);
  ovr += LEAGUE_ADJ[league] ?? 0;
  if (peak != null) {
    // An anchored great who was a regular that season lands near their peak
    // (the stats often understate them). A genuine fringe season (low
    // availability) is only capped, so it can still rate honestly low.
    ovr = A >= 0.5
      ? Math.min(peak, Math.max(ovr, peak - ANCHOR_GAP))
      : Math.max(peak - 22, Math.min(peak, ovr));
  }
  return { ovr: clamp(ovr, 48, 99), tier };
}
