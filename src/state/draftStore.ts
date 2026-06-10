"use client";
import { create } from "zustand";
import {
  ClubSeason,
  DraftState,
  OpponentTeam,
  SeedPlayer,
  WinTier,
  DEFAULT_PARAMS,
  FORMATIONS,
  formationByName,
  newDraft,
  rollClubSeason,
  assignPlayer,
  isComplete,
  teamStrengthFromDraft,
  createRng,
  dailySeed,
  todayKey,
  prestigeScore,
  Tactic,
  applyTactic,
  SeasonRun,
  MatchdayResult,
  createSeasonRun,
  playRound,
  finishRun,
} from "@/engine";
import { CURATED_ONLY, loadClubData } from "@/data/clubs";
import { saveRun, getCareer, saveCareer, getFounder, Career, RunRecord, RunMode, XiSlot } from "./storage";

interface DuelResult {
  tier: WinTier;
  points: number;
  prestige: number;
}
export interface DuelState {
  seed: string;
  turn: 1 | 2;
  p1: DuelResult | null;
  p2: DuelResult | null;
}

interface DraftStore {
  clubSeasons: ClubSeason[];
  opponentBank: OpponentTeam[];
  dataLoaded: boolean;
  teamCount: number;
  mode: RunMode;
  dailyDate: string | null;
  duel: DuelState | null;
  formationName: string;
  draft: DraftState;
  current: ClubSeason | null;
  rollNonce: number;
  run: SeasonRun | null;
  tactic: Tactic;
  tacticLog: Tactic[];
  resultSaved: boolean;
  lastRun: RunRecord | null;
  initData: () => Promise<void>;
  startFree: () => void;
  startDaily: (dateKey?: string) => void;
  startCareerDraft: () => void;
  continueCareer: () => void;
  startDuel: () => void;
  nextDuelTurn: () => void;
  setFormation: (name: string) => void;
  setTactic: (t: Tactic) => void;
  roll: () => void;
  pick: (player: SeedPlayer, slotId: string) => void;
  undoPick: () => void;
  reroll: () => void;
  simulate: () => void;
  playNext: () => MatchdayResult | null;
  playRemaining: () => void;
  reset: () => void;
}

const DEFAULT_FORMATION = FORMATIONS[0].name;
const freshDraft = (name: string, rerolls = 3) => newDraft(formationByName(name), rerolls);

function rollSeed(mode: RunMode, key: string | null, kind: string, nonce: number): string {
  return (mode === "daily" || mode === "duel") && key
    ? `${key}:${kind}:${nonce}`
    : `${kind}:${nonce}:${Date.now()}`;
}

const cleanSession = {
  current: null as ClubSeason | null,
  rollNonce: 0,
  run: null as SeasonRun | null,
  tactic: "balanced" as Tactic,
  tacticLog: [] as Tactic[],
  resultSaved: false,
  lastRun: null as RunRecord | null,
};

export const useDraftStore = create<DraftStore>((set, get) => ({
  clubSeasons: CURATED_ONLY.clubSeasons,
  opponentBank: CURATED_ONLY.opponentBank,
  dataLoaded: false,
  teamCount: CURATED_ONLY.clubSeasons.length,
  mode: "free",
  dailyDate: null,
  duel: null,
  formationName: DEFAULT_FORMATION,
  draft: freshDraft(DEFAULT_FORMATION),
  ...cleanSession,

  initData: async () => {
    if (get().dataLoaded) return;
    const data = await loadClubData();
    set({ clubSeasons: data.clubSeasons, opponentBank: data.opponentBank, dataLoaded: true, teamCount: data.clubSeasons.length });
  },

  // Founders get extra rerolls in free play only (daily/duel stay fair, career stays tense).
  startFree: () =>
    set({ mode: "free", dailyDate: null, duel: null, draft: freshDraft(get().formationName, getFounder() ? 6 : 3), ...cleanSession }),

  startDaily: (dateKey) =>
    set({ mode: "daily", dailyDate: dateKey ?? todayKey(), duel: null, draft: freshDraft(get().formationName), ...cleanSession }),

  startCareerDraft: () => set({ mode: "career", dailyDate: null, duel: null, draft: freshDraft(get().formationName), ...cleanSession }),

  continueCareer: () => {
    const c = getCareer();
    if (!c.active || c.picks.length === 0) return;
    // Squad churn: 3 random players move on; refill their slots via fresh rolls.
    const picks = [...c.picks];
    for (let i = 0; i < 3 && picks.length > 0; i++) picks.splice(Math.floor(Math.random() * picks.length), 1);
    set({
      mode: "career",
      dailyDate: null,
      duel: null,
      formationName: c.formation,
      draft: { formation: formationByName(c.formation), picks, rollsUsed: 0, rerollsRemaining: 2 },
      ...cleanSession,
    });
  },

  startDuel: () => {
    const seed = `duel:${Date.now()}:${Math.floor(Math.random() * 1e6)}`;
    set({
      mode: "duel",
      dailyDate: null,
      duel: { seed, turn: 1, p1: null, p2: null },
      draft: freshDraft(get().formationName),
      ...cleanSession,
    });
  },

  nextDuelTurn: () => {
    const { duel } = get();
    if (!duel || duel.turn !== 1) return;
    set({ duel: { ...duel, turn: 2 }, draft: freshDraft(get().formationName), ...cleanSession });
  },

  setFormation: (name) => {
    if (get().draft.picks.length > 0) return;
    set({ formationName: name, draft: freshDraft(name), current: null });
  },

  setTactic: (t) => set({ tactic: t }),

  roll: () => {
    const { rollNonce, mode, dailyDate, duel, clubSeasons } = get();
    const nonce = rollNonce + 1;
    const key = mode === "duel" ? duel?.seed ?? null : dailyDate;
    const cs = rollClubSeason(clubSeasons, createRng(rollSeed(mode, key, "roll", nonce)));
    set((s) => ({ current: cs, rollNonce: nonce, draft: { ...s.draft, rollsUsed: s.draft.rollsUsed + 1 } }));
  },

  pick: (player, slotId) => {
    const { draft, current } = get();
    if (!current) return;
    set({ draft: assignPlayer(draft, current, player, slotId), current: null });
  },

  undoPick: () => {
    const { draft, mode, run } = get();
    if (mode !== "free" || run || draft.picks.length === 0 || !getFounder()) return;
    set({ draft: { ...draft, picks: draft.picks.slice(0, -1) } });
  },

  reroll: () => {
    const { draft, rollNonce, mode, dailyDate, duel, clubSeasons } = get();
    if (draft.rerollsRemaining <= 0) return;
    const nonce = rollNonce + 1;
    const key = mode === "duel" ? duel?.seed ?? null : dailyDate;
    const cs = rollClubSeason(clubSeasons, createRng(rollSeed(mode, key, "reroll", nonce)));
    set({ current: cs, rollNonce: nonce, draft: { ...draft, rerollsRemaining: draft.rerollsRemaining - 1 } });
  },

  simulate: () => {
    const { draft, opponentBank, mode, dailyDate, duel } = get();
    if (!isComplete(draft)) return;
    const seed =
      mode === "daily" && dailyDate
        ? dailySeed(dailyDate)
        : mode === "duel" && duel
        ? duel.seed
        : `run:${Date.now()}:${Math.random()}`;
    set({ run: createSeasonRun("you", "Your XI", opponentBank, seed), tacticLog: [], resultSaved: false, lastRun: null });
  },

  playNext: () => {
    const { run, draft, tactic, tacticLog } = get();
    if (!run || run.matchdays.length >= run.schedule.length) return null;
    const strength = applyTactic(teamStrengthFromDraft(draft.picks), tactic);
    const { run: next, matchday } = playRound(run, strength, DEFAULT_PARAMS);
    set({ run: next, tacticLog: [...tacticLog, tactic] });
    if (next.matchdays.length >= next.schedule.length) recordResult(set, get);
    return matchday;
  },

  playRemaining: () => {
    let { run } = get();
    const { draft, tactic } = get();
    if (!run) return;
    const strength = applyTactic(teamStrengthFromDraft(draft.picks), tactic);
    const log = [...get().tacticLog];
    while (run.matchdays.length < run.schedule.length) {
      run = playRound(run, strength, DEFAULT_PARAMS).run;
      log.push(tactic);
    }
    set({ run, tacticLog: log });
    recordResult(set, get);
  },

  reset: () =>
    set({ mode: "free", dailyDate: null, duel: null, draft: freshDraft(get().formationName, getFounder() ? 6 : 3), ...cleanSession }),
}));

type Set = (partial: Partial<DraftStore>) => void;
type Get = () => DraftStore;

function recordResult(set: Set, get: Get): void {
  const { run, draft, mode, dailyDate, formationName, clubSeasons, resultSaved, duel, tacticLog } = get();
  if (!run || resultSaved || run.matchdays.length < run.schedule.length) return;

  const final = finishRun(run);
  const strength = teamStrengthFromDraft(draft.picks);
  const squadStrength = Math.round((strength.att + strength.def) / 2);
  const youId = run.yourTeamId;
  const grid = run.matchdays
    .map((md) => {
      const m = md.yourMatch;
      const youHome = m.homeId === youId;
      const won = (youHome && m.outcome === "home") || (!youHome && m.outcome === "away");
      return won ? "W" : m.outcome === "draw" ? "D" : "L";
    })
    .join("");
  const xi: XiSlot[] = draft.picks.map((p) => {
    const cs = clubSeasons.find((c) => c.id === p.fromClubSeasonId);
    return { name: p.player.name, pos: p.player.position, ovr: p.player.rating.ovr, club: p.clubName, season: cs?.seasonLabel ?? `${p.era}s` };
  });
  const r = final.yourRow;
  const prestige = prestigeScore(final.tier, r.points, squadStrength);

  const rec: RunRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dateKey: dailyDate ?? todayKey(),
    mode,
    formation: formationName,
    tier: final.tier,
    won: r.won,
    drawn: r.drawn,
    lost: r.lost,
    points: r.points,
    xi,
    grid,
    prestige,
    squadStrength,
    seed: run.seed,
    ts: Date.now(),
  };
  saveRun(rec);

  if (mode === "career") {
    const c = getCareer();
    const seasonNo = c.seasons + 1;
    const gained = prestige * seasonNo; // escalating: season N is worth N×
    const alive = final.tier !== "NONE";
    const next: Career = {
      active: alive,
      seasons: seasonNo,
      prestige: c.prestige + gained,
      bestSeasons: Math.max(c.bestSeasons, seasonNo),
      bestPrestige: Math.max(c.bestPrestige, c.prestige + gained),
      picks: draft.picks,
      formation: formationName,
    };
    saveCareer(next);
  }

  if (mode === "duel" && duel) {
    const result: DuelResult = { tier: final.tier, points: r.points, prestige };
    set({ duel: { ...duel, [duel.turn === 1 ? "p1" : "p2"]: result } as DuelState });
  }

  void tacticLog; // recorded implicitly via determinism: (seed, XI, tacticLog) reproduces the run
  set({ resultSaved: true, lastRun: rec });
}
