import { DraftPick, WinTier, yesterdayKey } from "@/engine";

const RUNS_KEY = "t38.runs.v1";
const STATS_KEY = "t38.stats.v1";
const CAREER_KEY = "t38.career.v1";

export interface XiSlot {
  name: string;
  pos: string;
  ovr: number;
  club: string;
  season: string;
}

export type RunMode = "free" | "daily" | "career" | "duel";

export interface RunRecord {
  id: string;
  dateKey: string;
  mode: RunMode;
  formation: string;
  tier: WinTier;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  xi: XiSlot[];
  grid: string; // 38-char W/D/L string for the share grid + replay
  prestige: number;
  squadStrength: number;
  seed: string; // run seed (for the provably-fair verifier)
  ts: number;
}

export interface DailyOutcome {
  tier: WinTier;
  won: number;
  drawn: number;
  lost: number;
  points: number;
}

export interface Stats {
  runs: number;
  perfect: number;
  invincible: number;
  champion: number;
  totalPrestige: number;
  bestPrestige: number;
  dailyStreak: number;
  longestDailyStreak: number;
  lastDailyDate: string | null;
  dailyByDate: Record<string, DailyOutcome>;
}

export const EMPTY_STATS: Stats = {
  runs: 0,
  perfect: 0,
  invincible: 0,
  champion: 0,
  totalPrestige: 0,
  bestPrestige: 0,
  dailyStreak: 0,
  longestDailyStreak: 0,
  lastDailyDate: null,
  dailyByDate: {},
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, val: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* quota / private mode: ignore */
  }
}

export function getRuns(): RunRecord[] {
  return read<RunRecord[]>(RUNS_KEY, []);
}
export function getStats(): Stats {
  return read<Stats>(STATS_KEY, EMPTY_STATS);
}
export function getDailyResult(dateKey: string): DailyOutcome | null {
  return getStats().dailyByDate[dateKey] ?? null;
}

/** Pure stats transition (unit-tested): fold a finished run into prior stats. */
export function applyRun(prev: Stats, run: RunRecord): Stats {
  const s: Stats = { ...prev, dailyByDate: { ...prev.dailyByDate } };
  s.runs += 1;
  if (run.tier === "PERFECT") s.perfect += 1;
  else if (run.tier === "INVINCIBLE") s.invincible += 1;
  else if (run.tier === "CHAMPION") s.champion += 1;
  s.totalPrestige += run.prestige;
  s.bestPrestige = Math.max(s.bestPrestige, run.prestige);

  if (run.mode === "daily") {
    s.dailyByDate[run.dateKey] = {
      tier: run.tier,
      won: run.won,
      drawn: run.drawn,
      lost: run.lost,
      points: run.points,
    };
    if (s.lastDailyDate === run.dateKey) {
      // already recorded today (lock should prevent this) — leave streak untouched
    } else if (s.lastDailyDate && yesterdayKey(run.dateKey) === s.lastDailyDate) {
      s.dailyStreak += 1;
    } else {
      s.dailyStreak = 1;
    }
    s.lastDailyDate = run.dateKey;
    s.longestDailyStreak = Math.max(s.longestDailyStreak, s.dailyStreak);
  }
  return s;
}

export function saveRun(run: RunRecord): Stats {
  const runs = getRuns();
  runs.unshift(run);
  write(RUNS_KEY, runs.slice(0, 200));
  const stats = applyRun(getStats(), run);
  write(STATS_KEY, stats);
  return stats;
}

export function clearAll(): void {
  write(RUNS_KEY, []);
  write(STATS_KEY, EMPTY_STATS);
  write(CAREER_KEY, EMPTY_CAREER);
}

/** Roguelike career: consecutive title-or-unbeaten seasons with forced squad churn. */
export interface Career {
  active: boolean;
  seasons: number; // completed seasons in the current career
  prestige: number; // career prestige (escalating multiplier per season)
  bestSeasons: number;
  bestPrestige: number;
  picks: DraftPick[]; // current career XI
  formation: string;
}

export const EMPTY_CAREER: Career = {
  active: false,
  seasons: 0,
  prestige: 0,
  bestSeasons: 0,
  bestPrestige: 0,
  picks: [],
  formation: "4-3-3",
};

export function getCareer(): Career {
  return read<Career>(CAREER_KEY, EMPTY_CAREER);
}
export function saveCareer(c: Career): void {
  write(CAREER_KEY, c);
}
