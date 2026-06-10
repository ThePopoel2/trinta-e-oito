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

/** Fill fields that older saves predate (prestige etc.). Crash-proofs legacy data. */
export function normalizeRun(r: Partial<RunRecord>): RunRecord {
  return {
    id: r.id ?? `legacy-${r.ts ?? Math.random().toString(36).slice(2)}`,
    dateKey: r.dateKey ?? "",
    mode: r.mode ?? "free",
    formation: r.formation ?? "4-3-3",
    tier: r.tier ?? "NONE",
    won: r.won ?? 0,
    drawn: r.drawn ?? 0,
    lost: r.lost ?? 0,
    points: r.points ?? 0,
    xi: r.xi ?? [],
    grid: r.grid ?? "",
    prestige: r.prestige ?? 0,
    squadStrength: r.squadStrength ?? 0,
    seed: r.seed ?? "",
    ts: r.ts ?? 0,
  };
}

const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);

export function normalizeStats(s: Partial<Stats>): Stats {
  return {
    runs: num(s.runs, 0),
    perfect: num(s.perfect, 0),
    invincible: num(s.invincible, 0),
    champion: num(s.champion, 0),
    // legacy saves could hold NaN here (undefined + prestige), not just undefined
    totalPrestige: num(s.totalPrestige, 0),
    bestPrestige: num(s.bestPrestige, 0),
    dailyStreak: num(s.dailyStreak, 0),
    longestDailyStreak: num(s.longestDailyStreak, 0),
    lastDailyDate: s.lastDailyDate ?? null,
    dailyByDate: s.dailyByDate ?? {},
  };
}

export function getRuns(): RunRecord[] {
  return read<Partial<RunRecord>[]>(RUNS_KEY, []).map(normalizeRun);
}
export function getStats(): Stats {
  return normalizeStats(read<Partial<Stats>>(STATS_KEY, EMPTY_STATS));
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
  return { ...EMPTY_CAREER, ...read<Partial<Career>>(CAREER_KEY, EMPTY_CAREER) };
}
export function saveCareer(c: Career): void {
  write(CAREER_KEY, c);
}

/** Founders Pass (cosmetics + free-mode comforts; never competitive). */
const FOUNDER_KEY = "t38.founder.v1";
const THEME_KEY = "t38.theme";
export type ThemeName = "default" | "away" | "classic" | "golden";

export function getFounder(): { key: string; since: number } | null {
  return read<{ key: string; since: number } | null>(FOUNDER_KEY, null);
}
export function saveFounder(key: string): void {
  write(FOUNDER_KEY, { key, since: Date.now() });
}
export function getTheme(): ThemeName {
  if (typeof window === "undefined") return "default";
  return (localStorage.getItem(THEME_KEY) as ThemeName) ?? "default";
}
export function setTheme(t: ThemeName): void {
  if (typeof window === "undefined") return;
  if (t === "default") {
    localStorage.removeItem(THEME_KEY);
    delete document.documentElement.dataset.theme;
  } else {
    localStorage.setItem(THEME_KEY, t);
    document.documentElement.dataset.theme = t;
  }
}
