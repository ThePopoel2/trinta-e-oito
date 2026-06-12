import { RunRecord, Stats, getRuns, getStats, getAlbum, getPuzzleResult } from "@/state/storage";
import { todayKey } from "@/engine";

export interface Achievement {
  id: string;
  icon: string;
  name: string;
  desc: string;
  earned: boolean;
}

function evaluate(runs: RunRecord[], stats: Stats, albumSize: number): Achievement[] {
  const leagueRuns = runs.filter((r) => ["free", "daily", "weekly", "challenge", "duel", "career"].includes(r.mode));
  const titled = leagueRuns.filter((r) => r.tier !== "NONE");
  const has = (earned: boolean, id: string, icon: string, name: string, desc: string): Achievement => ({
    id, icon, name, desc, earned,
  });

  return [
    has(stats.perfect > 0, "perfect", "◆", "Perfection", "Finish a season 38-0. The whole point."),
    has(stats.invincible > 0, "invincible", "🛡", "Invincible", "Go a whole season unbeaten."),
    has(stats.champion + stats.invincible + stats.perfect > 0, "champion", "🏆", "Champion", "Win the league."),
    has(
      titled.some((r) => r.squadStrength > 0 && r.squadStrength <= 68),
      "underdog", "🐺", "Underdogs", "Win a title with a squad rated 68 or less."
    ),
    has(
      titled.some((r) => (r.budget ?? null) !== null),
      "moneyball", "🧮", "Moneyball", "Win a title in Budget Draft."
    ),
    has(runs.some((r) => r.mode === "cup" && r.tier === "CHAMPION"), "continental", "🌍", "Continental", "Lift the Continental Cup."),
    has(runs.some((r) => r.mode === "gauntlet" && r.won >= 8), "gauntlet8", "⚔️", "Eight scalps", "Beat eight opponents in one gauntlet run."),
    has((stats.longestDailyStreak ?? 0) >= 3, "streak3", "🔥", "Habit", "A 3-day daily streak."),
    has((stats.longestDailyStreak ?? 0) >= 7, "streak7", "📅", "The regular", "A 7-day daily streak."),
    has(stats.runs >= 10, "runs10", "🎽", "Squad rotation", "Finish 10 seasons."),
    has(stats.runs >= 50, "runs50", "🎖", "Veteran", "Finish 50 seasons."),
    has(albumSize >= 100, "album100", "📒", "Collector", "100 stickers in the album."),
    has(albumSize >= 500, "album500", "📚", "Historian", "500 stickers in the album."),
    has(stats.totalPrestige >= 10000, "prestige10k", "✨", "Prestigious", "10,000 lifetime prestige."),
    has(Boolean(getPuzzleResult(todayKey())?.won), "puzzleToday", "🧩", "Sharp eye", "Solve today's Guess the XI."),
    has(
      leagueRuns.some((r) => r.boots !== undefined && (r.boots?.[0]?.[1] ?? 0) >= 30),
      "boots30", "👟", "Golden Boot", "One of your players scores 30+ in a season."
    ),
  ];
}

export function achievements(): Achievement[] {
  return evaluate(getRuns(), getStats(), Object.keys(getAlbum()).length);
}
