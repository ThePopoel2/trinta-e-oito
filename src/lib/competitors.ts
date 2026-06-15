/** Honest comparison data for "free alternative to X" pages. Nominative use of
 * names only, factual and non-disparaging; 38-0 is not affiliated with any of
 * these. Each captures a real, high-volume search query. */

export interface Competitor {
  slug: string;
  name: string;
  makers: string;
  /** the search phrase people actually type */
  searchAngle: string;
  tagline: string;
  /** honest: what the competitor genuinely does better */
  theirStrengths: string[];
  /** honest: where 38-0 wins for the person searching "free / browser / quick" */
  ourStrengths: string[];
  table: { row: string; them: string; us: string }[];
  whoThem: string;
  whoUs: string;
  faq: { q: string; a: string }[];
}

export const COMPETITORS: Competitor[] = [
  {
    slug: "football-manager",
    name: "Football Manager",
    makers: "Sports Interactive",
    searchAngle: "free Football Manager alternative",
    tagline:
      "Football Manager is the deepest management sim there is. 38-0 is the version you can finish on a phone, on a coffee break, for free.",
    theirStrengths: [
      "Enormous depth: tactics, training, scouting, transfers, staff, board politics",
      "A live database of real current players and youth prospects",
      "Decades of franchise polish and a huge mod community",
    ],
    ourStrengths: [
      "Completely free, in the browser, no install and no purchase",
      "A full season takes minutes, not a weekend",
      "You draft from 35 years of historic squads, not just the current one",
      "A shared daily challenge and a global leaderboard built in",
    ],
    table: [
      { row: "Price", them: "Paid (yearly release)", us: "Free, forever" },
      { row: "Install", them: "Desktop / console download", us: "Runs in any browser" },
      { row: "Time per season", them: "Many hours", us: "A few minutes" },
      { row: "Squads", them: "Current real players", us: "Real squads, 1990 to today" },
      { row: "Daily challenge", them: "No", us: "Yes, same dice for everyone" },
      { row: "Depth", them: "Very deep", us: "Light and fast by design" },
    ],
    whoThem:
      "Choose Football Manager if you want the deepest possible simulation and you have hours to give it. Nothing else comes close on depth.",
    whoUs:
      "Choose 38-0 if you want the feeling of a title run without the time sink: draft an XI, play a 38-game season, chase a perfect record, share the result. Free, instant, no download.",
    faq: [
      {
        q: "Is there a free version of Football Manager?",
        a: "Football Manager itself is a paid game. If you want a free, browser-based football management fix, 38-0 lets you draft a team from real historic squads and play a full season at no cost.",
      },
      {
        q: "Can I play a football manager game in the browser?",
        a: "Yes. 38-0 runs entirely in the browser with no install or signup, on phone or desktop.",
      },
    ],
  },
  {
    slug: "ea-fc",
    name: "EA Sports FC (FIFA)",
    makers: "EA Sports",
    searchAngle: "free FIFA / EA FC alternative",
    tagline:
      "EA FC is the licensed, photo-real arcade game. 38-0 is the free, names-and-numbers game about football history and a perfect season.",
    theirStrengths: [
      "Official licenses, real kits, faces, stadiums and broadcast presentation",
      "Fast arcade matches you control with a pad",
      "Ultimate Team and online multiplayer",
    ],
    ourStrengths: [
      "Free, browser, no console or purchase required",
      "About football history and squad-building, not reflexes",
      "Honest, original ratings across 35 years, not a yearly roster",
      "A daily puzzle and leaderboard you can play in two minutes",
    ],
    table: [
      { row: "Price", them: "Paid + in-app purchases", us: "Free, no purchases that affect play" },
      { row: "Platform", them: "Console / PC", us: "Any browser" },
      { row: "Style", them: "Arcade match control", us: "Draft and simulate" },
      { row: "Licenses", them: "Official", us: "Names and facts only" },
      { row: "History", them: "Current season + some legends", us: "Every big-league squad since 1990" },
    ],
    whoThem:
      "Choose EA FC if you want to control matches with a controller, with official licenses and online play.",
    whoUs:
      "Choose 38-0 if you love the squads and the history more than the gameplay, and you want something free you can open in a browser and finish quickly.",
    faq: [
      {
        q: "Is there a free football game like FIFA?",
        a: "EA Sports FC is a paid console game. For a free, browser-based football game, 38-0 lets you draft real historic squads and chase a perfect season at no cost.",
      },
    ],
  },
  {
    slug: "top-eleven",
    name: "Top Eleven",
    makers: "Nordeus",
    searchAngle: "Top Eleven alternative without the wait or ads",
    tagline:
      "Top Eleven is the mobile manager with timers and ads. 38-0 is a manager with no timers, no energy bars, and nothing to buy.",
    theirStrengths: [
      "Persistent club you build over weeks",
      "Live PvP associations and events",
      "Big mobile player base",
    ],
    ourStrengths: [
      "No timers, no energy, no ads, no microtransactions",
      "Play a whole season right now instead of waiting on cooldowns",
      "Real historic squads instead of generated players",
      "Same daily dice for everyone, with a global table",
    ],
    table: [
      { row: "Price model", them: "Free with ads + purchases", us: "Free, no ads, no purchases" },
      { row: "Timers / energy", them: "Yes", us: "None" },
      { row: "Players", them: "Generated", us: "Real, 1990 to today" },
      { row: "Session length", them: "Short, gated by timers", us: "Short, no gates" },
    ],
    whoThem:
      "Choose Top Eleven if you want a persistent club to tend daily over a long time, with live PvP.",
    whoUs:
      "Choose 38-0 if you are tired of timers and ads and just want to draft, play a season, and chase a perfect record whenever you feel like it.",
    faq: [
      {
        q: "Is there a football manager game with no ads or timers?",
        a: "Yes. 38-0 is free with no ads, no energy timers and no purchases that affect play. You draft a team and play a full season immediately.",
      },
    ],
  },
  {
    slug: "online-soccer-manager",
    name: "Online Soccer Manager (OSM)",
    makers: "Gamebasics",
    searchAngle: "Online Soccer Manager alternative, browser",
    tagline:
      "OSM puts you in charge of a real club's current squad. 38-0 hands you the dice and 35 years of history to build from.",
    theirStrengths: [
      "Manage a real licensed club in a real current league",
      "Long-running leagues against other managers",
      "Established browser and mobile presence",
    ],
    ourStrengths: [
      "Draft from historic squads, not just this season",
      "A single, tense goal: 38-0, a perfect season",
      "Daily shared challenge and original ratings across eras",
      "No account required to play",
    ],
    table: [
      { row: "Squad", them: "Current real clubs", us: "Real squads, 1990 to today" },
      { row: "Account", them: "Required", us: "Not required" },
      { row: "Goal", them: "Win your league over time", us: "Go 38-0 in one season" },
      { row: "Daily mode", them: "No", us: "Yes" },
    ],
    whoThem:
      "Choose OSM if you want to manage a specific real club in an ongoing league against other people.",
    whoUs:
      "Choose 38-0 if you want history, originality and a sharp single goal, with no account and a fresh daily challenge.",
    faq: [
      {
        q: "What is a good browser football manager game?",
        a: "Online Soccer Manager and 38-0 are both browser games. 38-0 is free, needs no account, uses real squads from 1990 to today, and adds a daily challenge with a global leaderboard.",
      },
    ],
  },
];

export function competitorBySlug(slug: string): Competitor | undefined {
  return COMPETITORS.find((c) => c.slug === slug);
}
