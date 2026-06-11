import { normalizeRun, normalizeStats, RunRecord, Stats, Sticker } from "@/state/storage";

/** A device snapshot: every t38.* localStorage entry, values still JSON-encoded. */
export type Snapshot = Record<string, string>;

const PREFIX = "t38.";

/** Read the whole save as a snapshot. */
export function takeSnapshot(): Snapshot {
  const out: Snapshot = {};
  if (typeof window === "undefined") return out;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith(PREFIX)) out[k] = localStorage.getItem(k) ?? "";
  }
  return out;
}

/** Write a merged snapshot back (only t38.* keys are ever touched). */
export function applySnapshot(s: Snapshot): void {
  if (typeof window === "undefined") return;
  for (const [k, v] of Object.entries(s)) {
    if (k.startsWith(PREFIX)) localStorage.setItem(k, v);
  }
}

function parse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mergeRuns(local: string | undefined, remote: string | undefined): string {
  const byId = new Map<string, RunRecord>();
  for (const r of parse<Partial<RunRecord>[]>(remote, []).map(normalizeRun)) byId.set(r.id, r);
  for (const r of parse<Partial<RunRecord>[]>(local, []).map(normalizeRun)) byId.set(r.id, r);
  const all = [...byId.values()].sort((a, b) => b.ts - a.ts).slice(0, 200);
  return JSON.stringify(all);
}

function mergeStats(local: string | undefined, remote: string | undefined): string {
  const l = normalizeStats(parse<Partial<Stats>>(local, {}));
  const r = normalizeStats(parse<Partial<Stats>>(remote, {}));
  const merged: Stats = {
    runs: Math.max(l.runs, r.runs),
    perfect: Math.max(l.perfect, r.perfect),
    invincible: Math.max(l.invincible, r.invincible),
    champion: Math.max(l.champion, r.champion),
    totalPrestige: Math.max(l.totalPrestige, r.totalPrestige),
    bestPrestige: Math.max(l.bestPrestige, r.bestPrestige),
    dailyStreak: Math.max(l.dailyStreak, r.dailyStreak),
    longestDailyStreak: Math.max(l.longestDailyStreak, r.longestDailyStreak),
    lastDailyDate:
      !l.lastDailyDate || (r.lastDailyDate && r.lastDailyDate > l.lastDailyDate) ? r.lastDailyDate : l.lastDailyDate,
    dailyByDate: { ...r.dailyByDate, ...l.dailyByDate },
  };
  return JSON.stringify(merged);
}

function mergeAlbum(local: string | undefined, remote: string | undefined): string {
  const l = parse<Record<string, Sticker>>(local, {});
  const r = parse<Record<string, Sticker>>(remote, {});
  const merged: Record<string, Sticker> = { ...r };
  for (const [k, s] of Object.entries(l)) {
    const prev = merged[k];
    merged[k] = !prev || s.o > prev.o ? s : prev;
  }
  return JSON.stringify(merged);
}

function mergeMap(local: string | undefined, remote: string | undefined): string {
  return JSON.stringify({ ...parse<Record<string, unknown>>(remote, {}), ...parse<Record<string, unknown>>(local, {}) });
}

function mergeCareer(local: string | undefined, remote: string | undefined): string {
  const l = parse<{ bestPrestige?: number }>(local, {});
  const r = parse<{ bestPrestige?: number }>(remote, {});
  return (r.bestPrestige ?? 0) > (l.bestPrestige ?? 0) ? (remote as string) : (local ?? remote ?? "{}");
}

/** Merge a remote snapshot into the local one. Counters take the max, sets the
 * union — importing can only ever add. The remote device identity is adopted so
 * leaderboards and leagues unify across devices. */
export function mergeSnapshots(local: Snapshot, remote: Snapshot): Snapshot {
  const out: Snapshot = { ...local };
  for (const [k, v] of Object.entries(remote)) {
    if (!(k in out)) out[k] = v; // anything only the other device has
  }
  out[`${PREFIX}runs.v1`] = mergeRuns(local[`${PREFIX}runs.v1`], remote[`${PREFIX}runs.v1`]);
  out[`${PREFIX}stats.v1`] = mergeStats(local[`${PREFIX}stats.v1`], remote[`${PREFIX}stats.v1`]);
  out[`${PREFIX}album.v1`] = mergeAlbum(local[`${PREFIX}album.v1`], remote[`${PREFIX}album.v1`]);
  out[`${PREFIX}weekly.v1`] = mergeMap(local[`${PREFIX}weekly.v1`], remote[`${PREFIX}weekly.v1`]);
  out[`${PREFIX}puzzle.v1`] = mergeMap(local[`${PREFIX}puzzle.v1`], remote[`${PREFIX}puzzle.v1`]);
  if (local[`${PREFIX}career.v1`] || remote[`${PREFIX}career.v1`]) {
    out[`${PREFIX}career.v1`] = mergeCareer(local[`${PREFIX}career.v1`], remote[`${PREFIX}career.v1`]);
  }
  // identity adoption: this device becomes the same player as the source device
  if (remote[`${PREFIX}device`]) out[`${PREFIX}device`] = remote[`${PREFIX}device`];
  if (remote[`${PREFIX}name`]) out[`${PREFIX}name`] = remote[`${PREFIX}name`];
  return out;
}

/** Download the save as a file (data portability / offline backup). */
export function downloadSave(): void {
  const blob = new Blob([JSON.stringify({ v: 1, app: "38-0", ts: Date.now(), data: takeSnapshot() }, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `38-0-save-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Import a save file; returns an error message or null. */
export async function importSaveFile(file: File): Promise<string | null> {
  try {
    const parsed = JSON.parse(await file.text()) as { app?: string; data?: Snapshot };
    if (parsed.app !== "38-0" || !parsed.data) return "Not a 38-0 save file.";
    applySnapshot(mergeSnapshots(takeSnapshot(), parsed.data));
    return null;
  } catch {
    return "Could not read that file.";
  }
}
