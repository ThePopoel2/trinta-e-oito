"use client";
import { create } from "zustand";
import {
  ClubSeason,
  DraftState,
  GoalEvent,
  MatchResult,
  MatchdayResult,
  OpponentTeam,
  SeasonRun,
  SeedPlayer,
  Tactic,
  WinTier,
  DEFAULT_PARAMS,
  FORMATIONS,
  applyTactic,
  assignPlayer,
  buildTimeline,
  canAfford,
  createRng,
  createSeasonRun,
  dailySeed,
  finishRun,
  formationByName,
  isComplete,
  newDraft,
  playRound,
  prestigeScore,
  rollClubSeason,
  simulateMatch,
  teamStrengthFromDraft,
  todayKey,
} from "@/engine";
import { CURATED_ONLY, loadClubData } from "@/data/clubs";
import { ChallengePayload } from "@/lib/challenge";
import { saveRun, getCareer, saveCareer, getFounder, getClub, Career, RunRecord, RunMode, XiSlot } from "./storage";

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

export interface GauntletRound {
  oppName: string;
  match: MatchResult;
  events: GoalEvent[];
}
export interface GauntletState {
  seed: string;
  round: number; // completed scalps
  banked: number;
  over: boolean;
  endedBy: "draw" | "loss" | null;
  current: GauntletRound | null; // round being played/animated
}

interface DraftStore {
  clubSeasons: ClubSeason[];
  opponentBank: OpponentTeam[];
  dataLoaded: boolean;
  teamCount: number;
  mode: RunMode;
  dailyDate: string | null;
  duel: DuelState | null;
  challengeGhost: ChallengePayload | null;
  chSeed: string | null;
  gauntlet: GauntletState | null;
  budget: number | null;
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
  startChallenge: (p: ChallengePayload) => void;
  startGauntlet: () => void;
  gauntletNext: () => GauntletRound | null;
  gauntletResolve: () => void;
  setBudget: (b: number | null) => void;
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

function seedKeyFor(s: Pick<DraftStore, "mode" | "dailyDate" | "duel" | "chSeed" | "gauntlet">): string | null {
  if (s.mode === "daily") return s.dailyDate;
  if (s.mode === "duel") return s.duel?.seed ?? null;
  if (s.mode === "challenge") return s.chSeed;
  return null;
}

function rollSeed(key: string | null, kind: string, nonce: number): string {
  return key ? `${key}:${kind}:${nonce}` : `${kind}:${nonce}:${Date.now()}`;
}

const cleanSession = {
  current: null as ClubSeason | null,
  rollNonce: 0,
  run: null as SeasonRun | null,
  tactic: "balanced" as Tactic,
  tacticLog: [] as Tactic[],
  resultSaved: false,
  lastRun: null as RunRecord | null,
  gauntlet: null as GauntletState | null,
  challengeGhost: null as ChallengePayload | null,
  chSeed: null as string | null,
  budget: null as number | null,
};

const avgStrength = (o: OpponentTeam) => (o.strength.att + o.strength.def) / 2;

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

  // Founders get extra rerolls in free play only (competitive modes stay fair).
  startFree: () =>
    set({ mode: "free", dailyDate: null, duel: null, draft: freshDraft(get().formationName, getFounder() ? 6 : 3), ...cleanSession }),

  startDaily: (dateKey) =>
    set({ mode: "daily", dailyDate: dateKey ?? todayKey(), duel: null, draft: freshDraft(get().formationName), ...cleanSession }),

  startCareerDraft: () => set({ mode: "career", dailyDate: null, duel: null, draft: freshDraft(get().formationName), ...cleanSession }),

  continueCareer: () => {
    const c = getCareer();
    if (!c.active || c.picks.length === 0) return;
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
    set({ mode: "duel", dailyDate: null, duel: { seed, turn: 1, p1: null, p2: null }, draft: freshDraft(get().formationName), ...cleanSession });
  },

  nextDuelTurn: () => {
    const { duel } = get();
    if (!duel || duel.turn !== 1) return;
    set({ duel: { ...duel, turn: 2 }, draft: freshDraft(get().formationName), ...cleanSession });
  },

  startChallenge: (p) =>
    set({
      mode: "challenge",
      dailyDate: null,
      duel: null,
      draft: freshDraft(get().formationName),
      ...cleanSession,
      challengeGhost: p,
      chSeed: p.seed,
      budget: p.budget,
    }),

  startGauntlet: () => set({ mode: "gauntlet", dailyDate: null, duel: null, draft: freshDraft(get().formationName), ...cleanSession }),

  gauntletNext: () => {
    const { gauntlet, draft, tactic, opponentBank, clubSeasons } = get();
    if (!gauntlet || gauntlet.over || gauntlet.current) return gauntlet?.current ?? null;
    const r = gauntlet.round + 1;
    const sorted = [...opponentBank].sort((a, b) => avgStrength(b) - avgStrength(a));
    const pool = sorted.slice(0, Math.max(8, Math.floor(sorted.length * 0.35 / r)));
    const opp = pool[Math.floor(createRng(`${gauntlet.seed}:pick:${r}`)() * pool.length)];
    const my = applyTactic(teamStrengthFromDraft(draft.picks), tactic);
    const match = simulateMatch("you", opp.id, my, opp.strength, DEFAULT_PARAMS, createRng(`${gauntlet.seed}:m:${r}`)());
    const oppPlayers = clubSeasons.find((c) => c.id === opp.id)?.players ?? [];
    const events = buildTimeline(match.homeGoals, match.awayGoals, draft.picks.map((p) => p.player), oppPlayers, createRng(`${gauntlet.seed}:tl:${r}`));
    const current: GauntletRound = { oppName: opp.name, match, events };
    set({ gauntlet: { ...gauntlet, current } });
    return current;
  },

  gauntletResolve: () => {
    const { gauntlet, draft, formationName, clubSeasons } = get();
    if (!gauntlet?.current) return;
    const m = gauntlet.current.match;
    const won = m.homeGoals > m.awayGoals;
    if (won) {
      const round = gauntlet.round + 1;
      set({ gauntlet: { ...gauntlet, round, banked: gauntlet.banked + round * 50, current: null } });
      return;
    }
    const endedBy = m.homeGoals === m.awayGoals ? "draw" : "loss";
    const strength = teamStrengthFromDraft(draft.picks);
    const xi: XiSlot[] = draft.picks.map((p) => {
      const cs = clubSeasons.find((c) => c.id === p.fromClubSeasonId);
      return { name: p.player.name, pos: p.player.position, ovr: p.player.rating.ovr, club: p.clubName, season: cs?.seasonLabel ?? `${p.era}s` };
    });
    const rec: RunRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dateKey: todayKey(),
      mode: "gauntlet",
      formation: formationName,
      tier: "NONE",
      won: gauntlet.round,
      drawn: endedBy === "draw" ? 1 : 0,
      lost: endedBy === "loss" ? 1 : 0,
      points: gauntlet.round * 3,
      xi,
      grid: "W".repeat(gauntlet.round) + (endedBy === "draw" ? "D" : "L"),
      prestige: gauntlet.banked,
      squadStrength: Math.round((strength.att + strength.def) / 2),
      seed: gauntlet.seed,
      ts: Date.now(),
    };
    saveRun(rec);
    set({ gauntlet: { ...gauntlet, over: true, endedBy, current: null }, resultSaved: true, lastRun: rec });
  },

  setBudget: (b) => {
    const { draft, mode } = get();
    if (mode !== "free" || draft.picks.length > 0) return;
    set({ budget: b });
  },

  setFormation: (name) => {
    if (get().draft.picks.length > 0) return;
    set({ formationName: name, draft: freshDraft(name, get().draft.rerollsRemaining), current: null });
  },

  setTactic: (t) => set({ tactic: t }),

  roll: () => {
    const s = get();
    const nonce = s.rollNonce + 1;
    const cs = rollClubSeason(s.clubSeasons, createRng(rollSeed(seedKeyFor(s), "roll", nonce)));
    set((st) => ({ current: cs, rollNonce: nonce, draft: { ...st.draft, rollsUsed: st.draft.rollsUsed + 1 } }));
  },

  pick: (player, slotId) => {
    const { draft, current, budget } = get();
    if (!current) return;
    if (budget !== null && !canAfford(budget, draft.picks, draft.formation.slots.length, player.rating.ovr)) return;
    set({ draft: assignPlayer(draft, current, player, slotId), current: null });
  },

  undoPick: () => {
    const { draft, mode, run } = get();
    if (mode !== "free" || run || draft.picks.length === 0 || !getFounder()) return;
    set({ draft: { ...draft, picks: draft.picks.slice(0, -1) } });
  },

  reroll: () => {
    const s = get();
    if (s.draft.rerollsRemaining <= 0) return;
    const nonce = s.rollNonce + 1;
    const cs = rollClubSeason(s.clubSeasons, createRng(rollSeed(seedKeyFor(s), "reroll", nonce)));
    set({ current: cs, rollNonce: nonce, draft: { ...s.draft, rerollsRemaining: s.draft.rerollsRemaining - 1 } });
  },

  simulate: () => {
    const { draft, opponentBank, mode, dailyDate, duel, chSeed } = get();
    if (!isComplete(draft)) return;
    if (mode === "gauntlet") {
      set({ gauntlet: { seed: `gauntlet:${Date.now()}:${Math.floor(Math.random() * 1e6)}`, round: 0, banked: 0, over: false, endedBy: null, current: null } });
      return;
    }
    const seed =
      mode === "daily" && dailyDate
        ? dailySeed(dailyDate)
        : mode === "duel" && duel
        ? duel.seed
        : mode === "challenge" && chSeed
        ? chSeed
        : `run:${Date.now()}:${Math.random()}`;
    set({ run: createSeasonRun("you", getClub().name, opponentBank, seed), tacticLog: [], resultSaved: false, lastRun: null });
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
  const { run, draft, mode, dailyDate, formationName, clubSeasons, resultSaved, duel, budget } = get();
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
    budget,
    ts: Date.now(),
  };
  saveRun(rec);

  if (mode === "career") {
    const c = getCareer();
    const seasonNo = c.seasons + 1;
    const gained = prestige * seasonNo;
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

  set({ resultSaved: true, lastRun: rec });
}
