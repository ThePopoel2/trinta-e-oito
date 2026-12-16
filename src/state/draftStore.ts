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
  eligiblePlayers,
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
  yourMatchTimeline,
  drawCup,
  aggregate,
  shootout,
  underdogMultiplier,
  doubleRoundRobin,
  emptyRow,
  sortStandings,
  CupDraw,
  StandingRow,
} from "@/engine";
import { CURATED_ONLY, loadClubData } from "@/data/clubs";
import { fold } from "@/lib/fold";
import { ChallengePayload } from "@/lib/challenge";
import { clubSlug } from "@/lib/slug";
import { WeeklyRule } from "@/lib/weekly";
import {
  saveRun,
  getCareer,
  saveCareer,
  getFounder,
  getClub,
  addStickers,
  saveWeeklyResult,
  Career,
  RunRecord,
  RunMode,
  XiSlot,
} from "./storage";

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

export interface CupMatch {
  label: string;
  oppId: string;
  oppName: string;
  match: MatchResult;
  events: GoalEvent[];
  otherMatch: MatchResult | null; // the other group fixture this round
}
export interface CupState {
  seed: string;
  draw: CupDraw;
  stage: "group" | "qf" | "sf" | "final";
  groupRound: number; // completed group rounds (0..6)
  rows: Record<string, StandingRow>;
  legs: MatchResult[]; // current knockout tie
  current: CupMatch | null;
  results: { label: string; match: MatchResult; youHome: boolean }[];
  banked: number;
  over: boolean;
  won: boolean;
  outAt: string | null;
  pens: { you: number; opp: number; youWin: boolean } | null;
}

/** Free-play themed drafts launched from SEO pages: lock the dice to one
 * season ("2003-04 only") or one club's whole history ("all-time Arsenal"). */
export interface PoolFilter {
  season?: string;
  clubSlug?: string;
  label: string;
}

export function filterPool(clubSeasons: ClubSeason[], f: PoolFilter): ClubSeason[] {
  return clubSeasons.filter(
    (c) => (!f.season || c.seasonLabel === f.season) && (!f.clubSlug || clubSlug(c.clubName) === f.clubSlug)
  );
}

interface DraftStore {
  clubSeasons: ClubSeason[];
  opponentBank: OpponentTeam[];
  dataLoaded: boolean;
  teamCount: number;
  poolFilter: PoolFilter | null;
  mode: RunMode;
  dailyDate: string | null;
  duel: DuelState | null;
  challengeGhost: ChallengePayload | null;
  chSeed: string | null;
  gauntlet: GauntletState | null;
  cup: CupState | null;
  weeklyKey: string | null;
  weeklyRule: WeeklyRule | null;
  lastNewStickers: number;
  budget: number | null;
  formationConfirmed: boolean;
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
  startCup: () => void;
  cupNext: () => CupMatch | null;
  cupResolve: () => void;
  startWeekly: (key: string, rule: WeeklyRule) => void;
  setPoolFilter: (f: PoolFilter | null) => void;
  setBudget: (b: number | null) => void;
  setFormation: (name: string) => void;
  confirmFormation: (v: boolean) => void;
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

function seedKeyFor(s: Pick<DraftStore, "mode" | "dailyDate" | "duel" | "chSeed" | "weeklyKey">): string | null {
  if (s.mode === "daily") return s.dailyDate;
  if (s.mode === "duel") return s.duel?.seed ?? null;
  if (s.mode === "challenge") return s.chSeed;
  if (s.mode === "weekly") return s.weeklyKey ? `weekly:${s.weeklyKey}` : null;
  return null;
}

/** The Weekly can restrict which club-seasons the dice may land on; free play
 * supports themed pools (one season, one club's history) via PoolFilter. */
function rollPool(s: Pick<DraftStore, "mode" | "weeklyRule" | "clubSeasons" | "poolFilter">) {
  const r = s.weeklyRule;
  if (s.mode === "weekly" && r) {
    return s.clubSeasons.filter(
      (c) => (r.era === undefined || c.era === r.era) && (!r.league || c.league === r.league)
    );
  }
  if (s.mode === "free" && s.poolFilter) {
    const pool = filterPool(s.clubSeasons, s.poolFilter);
    if (pool.length > 0) return pool;
  }
  return s.clubSeasons;
}

function rollSeed(key: string | null, kind: string, nonce: number): string {
  return key ? `${key}:${kind}:${nonce}` : `${kind}:${nonce}:${Date.now()}`;
}

/** Players from `cs` the user could actually sign right now: fits an open
 * slot, not already in the XI (by folded name), within budget and the weekly
 * OVR cap. Mirrors the guards in `pick` and the DraftView list. */
export function pickablePlayers(
  s: Pick<DraftStore, "draft" | "budget" | "weeklyRule">,
  cs: ClubSeason
): SeedPlayer[] {
  const signed = new Set(s.draft.picks.map((p) => fold(p.player.name)));
  return eligiblePlayers(cs, s.draft).filter(
    (p) =>
      !signed.has(fold(p.name)) &&
      (s.budget === null || canAfford(s.budget, s.draft.picks, s.draft.formation.slots.length, p.rating.ovr)) &&
      (s.weeklyRule?.maxOvr === undefined || p.rating.ovr <= s.weeklyRule.maxOvr)
  );
}

const MAX_ROLL_TRIES = 40;

/** Roll the dice, skipping club-seasons with nobody signable so a draft can
 * never soft-lock (no pick possible, no rerolls left). Deterministic: the
 * first try uses the same seed as before, skips advance the nonce. */
function rollUsable(s: DraftStore, kind: string): { cs: ClubSeason; nonce: number } {
  const pool = rollPool(s);
  const key = seedKeyFor(s);
  let nonce = s.rollNonce;
  let cs: ClubSeason | null = null;
  for (let i = 0; i < MAX_ROLL_TRIES; i++) {
    nonce += 1;
    cs = rollClubSeason(pool, createRng(rollSeed(key, kind, nonce)));
    if (pickablePlayers(s, cs).length > 0) break;
  }
  return { cs: cs!, nonce };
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
  cup: null as CupState | null,
  challengeGhost: null as ChallengePayload | null,
  chSeed: null as string | null,
  weeklyKey: null as string | null,
  weeklyRule: null as WeeklyRule | null,
  lastNewStickers: 0,
  budget: null as number | null,
  formationConfirmed: false,
  poolFilter: null as PoolFilter | null,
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
      formationConfirmed: true, // career keeps last season's shape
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

  startCup: () => set({ mode: "cup", dailyDate: null, duel: null, draft: freshDraft(get().formationName), ...cleanSession }),

  startWeekly: (key, rule) =>
    set({
      mode: "weekly",
      dailyDate: null,
      duel: null,
      draft: freshDraft(get().formationName),
      ...cleanSession,
      weeklyKey: key,
      weeklyRule: rule,
      budget: rule.budget ?? null,
    }),

  cupNext: () => {
    const { cup, draft, tactic, clubSeasons } = get();
    if (!cup || cup.over || cup.current) return cup?.current ?? null;
    const my = applyTactic(teamStrengthFromDraft(draft.picks), tactic);
    const youPlayers = draft.picks.map((p) => p.player);
    const oppPlayersOf = (id: string) => clubSeasons.find((c) => c.id === id)?.players ?? [];

    if (cup.stage === "group") {
      const ids = ["you", ...cup.draw.group.map((g) => g.id)];
      const fixtures = doubleRoundRobin(ids)[cup.groupRound];
      const mine = fixtures.find((f) => f.homeId === "you" || f.awayId === "you")!;
      const other = fixtures.find((f) => f !== mine) ?? null;
      const oppId = mine.homeId === "you" ? mine.awayId : mine.homeId;
      const opp = cup.draw.group.find((g) => g.id === oppId)!;
      const youHome = mine.homeId === "you";
      const rng = createRng(`${cup.seed}:g:${cup.groupRound}`);
      const match = simulateMatch(
        mine.homeId,
        mine.awayId,
        youHome ? my : opp.strength,
        youHome ? opp.strength : my,
        DEFAULT_PARAMS,
        rng()
      );
      let otherMatch: MatchResult | null = null;
      if (other) {
        const h = cup.draw.group.find((g) => g.id === other.homeId)!;
        const a = cup.draw.group.find((g) => g.id === other.awayId)!;
        otherMatch = simulateMatch(other.homeId, other.awayId, h.strength, a.strength, DEFAULT_PARAMS, rng());
      }
      const events = buildTimeline(
        match.homeGoals,
        match.awayGoals,
        youHome ? youPlayers : oppPlayersOf(oppId),
        youHome ? oppPlayersOf(oppId) : youPlayers,
        createRng(`${cup.seed}:gtl:${cup.groupRound}`)
      );
      const current: CupMatch = { label: `Group · MD ${cup.groupRound + 1}/6`, oppId, oppName: opp.name, match, events, otherMatch };
      set({ cup: { ...cup, current } });
      return current;
    }

    // knockout: leg 1 away, leg 2 home; final is one match
    const opp = cup.draw[cup.stage];
    const leg = cup.legs.length + 1;
    const youHome = cup.stage === "final" ? true : leg === 2;
    const rng = createRng(`${cup.seed}:${cup.stage}:${leg}`);
    const match = simulateMatch(
      youHome ? "you" : opp.id,
      youHome ? opp.id : "you",
      youHome ? my : opp.strength,
      youHome ? opp.strength : my,
      DEFAULT_PARAMS,
      rng()
    );
    const events = buildTimeline(
      match.homeGoals,
      match.awayGoals,
      youHome ? youPlayers : oppPlayersOf(opp.id),
      youHome ? oppPlayersOf(opp.id) : youPlayers,
      createRng(`${cup.seed}:${cup.stage}tl:${leg}`)
    );
    const label =
      cup.stage === "final" ? "THE FINAL" : `${cup.stage.toUpperCase()} · Leg ${leg}/2${leg === 2 ? ` · agg ${aggregate(cup.legs, "you").you}-${aggregate(cup.legs, "you").opp}` : ""}`;
    const current: CupMatch = { label, oppId: opp.id, oppName: opp.name, match, events, otherMatch: null };
    set({ cup: { ...cup, current } });
    return current;
  },

  cupResolve: () => {
    const { cup } = get();
    if (!cup?.current) return;
    const { match, otherMatch, label } = cup.current;
    const youHome = match.homeId === "you";
    const youGoals = youHome ? match.homeGoals : match.awayGoals;
    const oppGoals = youHome ? match.awayGoals : match.homeGoals;
    const won = youGoals > oppGoals;
    const drew = youGoals === oppGoals;
    const results = [...cup.results, { label, match, youHome }];

    if (cup.stage === "group") {
      const rows: Record<string, StandingRow> = {};
      for (const [k, v] of Object.entries(cup.rows)) rows[k] = { ...v };
      for (const m of [match, otherMatch].filter(Boolean) as MatchResult[]) {
        const h = rows[m.homeId];
        const a = rows[m.awayId];
        h.played++; a.played++;
        h.gf += m.homeGoals; h.ga += m.awayGoals;
        a.gf += m.awayGoals; a.ga += m.homeGoals;
        if (m.outcome === "home") { h.won++; h.points += 3; a.lost++; }
        else if (m.outcome === "away") { a.won++; a.points += 3; h.lost++; }
        else { h.drawn++; a.drawn++; h.points++; a.points++; }
        h.gd = h.gf - h.ga; a.gd = a.gf - a.ga;
      }
      const groupRound = cup.groupRound + 1;
      const banked = cup.banked + (won ? 40 : drew ? 10 : 0);
      if (groupRound < 6) {
        set({ cup: { ...cup, rows, groupRound, banked, current: null, results } });
        return;
      }
      const table = sortStandings(Object.values(rows));
      const pos = table.findIndex((r) => r.teamId === "you") + 1;
      if (pos <= 2) {
        set({ cup: { ...cup, rows, groupRound, banked: banked + 150, current: null, results, stage: "qf", legs: [] } });
      } else {
        finishCup(set, get, { ...cup, rows, groupRound, banked, current: null, results }, false, "the group stage");
      }
      return;
    }

    // knockout
    const legs = [...cup.legs, match];
    const isFinal = cup.stage === "final";
    const tieOver = isFinal || legs.length === 2;
    if (!tieOver) {
      set({ cup: { ...cup, legs, current: null, results } });
      return;
    }
    const agg = aggregate(legs, "you");
    let through = agg.you > agg.opp;
    let pens: CupState["pens"] = null;
    if (agg.you === agg.opp) {
      pens = shootout(createRng(`${cup.seed}:pens:${cup.stage}`));
      through = pens.youWin;
    }
    if (!through) {
      finishCup(set, get, { ...cup, legs, current: null, results, pens }, false, isFinal ? "the final" : `the ${cup.stage.toUpperCase()}`);
      return;
    }
    if (isFinal) {
      finishCup(set, get, { ...cup, legs, current: null, results, pens, banked: cup.banked + 1500 }, true, null);
      return;
    }
    const bonus = cup.stage === "qf" ? 350 : 600;
    set({
      cup: { ...cup, legs: [], current: null, results, pens: null, banked: cup.banked + bonus, stage: cup.stage === "qf" ? "sf" : "final" },
    });
  },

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
    const fresh = collectStickers(get);
    set({ gauntlet: { ...gauntlet, over: true, endedBy, current: null }, resultSaved: true, lastRun: rec, lastNewStickers: fresh });
  },

  setPoolFilter: (f) => {
    const { draft, mode } = get();
    if (mode !== "free" || draft.picks.length > 0) return;
    set({ poolFilter: f });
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

  confirmFormation: (v) => {
    if (!v && get().draft.picks.length > 0) return; // can't reopen once drafting started
    set({ formationConfirmed: v });
  },

  setTactic: (t) => set({ tactic: t }),

  roll: () => {
    const { cs, nonce } = rollUsable(get(), "roll");
    set((st) => ({ current: cs, rollNonce: nonce, draft: { ...st.draft, rollsUsed: st.draft.rollsUsed + 1 } }));
  },

  pick: (player, slotId) => {
    const { draft, current, budget, weeklyRule } = get();
    if (!current) return;
    if (draft.picks.some((p) => fold(p.player.name) === fold(player.name))) return; // no duplicate players
    if (budget !== null && !canAfford(budget, draft.picks, draft.formation.slots.length, player.rating.ovr)) return;
    if (weeklyRule?.maxOvr !== undefined && player.rating.ovr > weeklyRule.maxOvr) return;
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
    const { cs, nonce } = rollUsable(s, "reroll");
    set({ current: cs, rollNonce: nonce, draft: { ...s.draft, rerollsRemaining: s.draft.rerollsRemaining - 1 } });
  },

  simulate: () => {
    const { draft, opponentBank, mode, dailyDate, duel, chSeed, weeklyKey } = get();
    if (!isComplete(draft)) return;
    if (mode === "gauntlet") {
      set({ gauntlet: { seed: `gauntlet:${Date.now()}:${Math.floor(Math.random() * 1e6)}`, round: 0, banked: 0, over: false, endedBy: null, current: null } });
      return;
    }
    if (mode === "cup") {
      const seed = `cup:${Date.now()}:${Math.floor(Math.random() * 1e6)}`;
      const draw = drawCup(opponentBank, seed);
      const rows: Record<string, StandingRow> = { you: emptyRow("you", getClub().name) };
      for (const g of draw.group) rows[g.id] = emptyRow(g.id, g.name);
      set({
        cup: { seed, draw, stage: "group", groupRound: 0, rows, legs: [], current: null, results: [], banked: 0, over: false, won: false, outAt: null, pens: null },
      });
      return;
    }
    const seed =
      mode === "daily" && dailyDate
        ? dailySeed(dailyDate)
        : mode === "duel" && duel
        ? duel.seed
        : mode === "challenge" && chSeed
        ? chSeed
        : mode === "weekly" && weeklyKey
        ? `weekly:${weeklyKey}`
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

/* ---- draft persistence: an in-progress draft survives a refresh ----
   Only the drafting phase is saved (not mid-season playback or cup/gauntlet
   sessions, which are quick to replay). Restored on load; same-day dailies
   resume exactly where they were. */
const DRAFT_KEY = "t38.draft.v1";

interface SavedDraft {
  mode: RunMode;
  dailyDate: string | null;
  formationName: string;
  formationConfirmed: boolean;
  draft: DraftState;
  current: ClubSeason | null;
  rollNonce: number;
  budget: number | null;
  weeklyKey: string | null;
  weeklyRule: WeeklyRule | null;
  chSeed: string | null;
  challengeGhost: ChallengePayload | null;
  poolFilter: PoolFilter | null;
}

if (typeof window !== "undefined") {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as SavedDraft;
      if (saved.draft?.picks?.length > 0 || saved.formationConfirmed || saved.current) {
        useDraftStore.setState({ ...saved });
      }
    }
  } catch {
    /* corrupt save: start fresh */
  }

  let t: ReturnType<typeof setTimeout> | null = null;
  useDraftStore.subscribe((s) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => {
      try {
        // only the drafting phase is worth restoring
        if (s.run || s.cup || s.gauntlet || s.mode === "duel" || s.resultSaved) {
          localStorage.removeItem(DRAFT_KEY);
          return;
        }
        if (s.draft.picks.length === 0 && !s.formationConfirmed && !s.current) {
          localStorage.removeItem(DRAFT_KEY);
          return;
        }
        const save: SavedDraft = {
          mode: s.mode,
          dailyDate: s.dailyDate,
          formationName: s.formationName,
          formationConfirmed: s.formationConfirmed,
          draft: s.draft,
          current: s.current,
          rollNonce: s.rollNonce,
          budget: s.budget,
          weeklyKey: s.weeklyKey,
          weeklyRule: s.weeklyRule,
          chSeed: s.chSeed,
          challengeGhost: s.challengeGhost,
          poolFilter: s.poolFilter,
        };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(save));
      } catch {
        /* quota / private mode */
      }
    }, 250);
  });
}

type Set = (partial: Partial<DraftStore>) => void;
type Get = () => DraftStore;

/** Every fielded player becomes a sticker in the album. Returns new-sticker count. */
function collectStickers(get: Get): number {
  const { draft, clubSeasons } = get();
  return addStickers(
    draft.picks.map((p) => {
      const cs = clubSeasons.find((c) => c.id === p.fromClubSeasonId);
      return { name: p.player.name, league: cs?.league ?? "Big-5", era: p.era, ovr: p.player.rating.ovr };
    })
  );
}

function xiOf(get: Get): XiSlot[] {
  const { draft, clubSeasons } = get();
  return draft.picks.map((p) => {
    const cs = clubSeasons.find((c) => c.id === p.fromClubSeasonId);
    return { name: p.player.name, pos: p.player.position, ovr: p.player.rating.ovr, club: p.clubName, season: cs?.seasonLabel ?? `${p.era}s` };
  });
}

function finishCup(set: Set, get: Get, cup: CupState, won: boolean, outAt: string | null): void {
  const { draft, formationName } = get();
  const strength = teamStrengthFromDraft(draft.picks);
  const squadStrength = Math.round((strength.att + strength.def) / 2);
  const prestige = Math.round(cup.banked * underdogMultiplier(squadStrength));
  const grid = cup.results
    .map(({ match, youHome }) => {
      const yg = youHome ? match.homeGoals : match.awayGoals;
      const og = youHome ? match.awayGoals : match.homeGoals;
      return yg > og ? "W" : yg === og ? "D" : "L";
    })
    .join("");
  const rec: RunRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dateKey: todayKey(),
    mode: "cup",
    formation: formationName,
    tier: won ? "CHAMPION" : "NONE",
    won: grid.split("").filter((c) => c === "W").length,
    drawn: grid.split("").filter((c) => c === "D").length,
    lost: grid.split("").filter((c) => c === "L").length,
    points: 0,
    xi: xiOf(get),
    grid,
    prestige,
    squadStrength,
    seed: cup.seed,
    ts: Date.now(),
  };
  saveRun(rec);
  const fresh = collectStickers(get);
  set({ cup: { ...cup, over: true, won, outAt }, resultSaved: true, lastRun: rec, lastNewStickers: fresh });
}

function recordResult(set: Set, get: Get): void {
  const { run, draft, mode, dailyDate, formationName, clubSeasons, resultSaved, duel, budget, weeklyKey } = get();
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

  // Golden Boot: replay each matchday's canonical timeline and tally YOUR scorers
  const yourPlayers = draft.picks.map((p) => p.player);
  const tally = new Map<string, number>();
  for (const md of run.matchdays) {
    const m = md.yourMatch;
    const youHome = m.homeId === youId;
    const oppId = youHome ? m.awayId : m.homeId;
    const oppPlayers = clubSeasons.find((c) => c.id === oppId)?.players ?? [];
    for (const e of yourMatchTimeline(md.round, m, youId, yourPlayers, oppPlayers)) {
      if ((youHome && e.side === "home") || (!youHome && e.side === "away")) {
        tally.set(e.scorer, (tally.get(e.scorer) ?? 0) + 1);
      }
    }
  }
  const boots = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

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
    boots,
    ts: Date.now(),
  };
  saveRun(rec);
  const fresh = collectStickers(get);

  if (mode === "weekly" && weeklyKey) {
    saveWeeklyResult(weeklyKey, { tier: final.tier, points: r.points, prestige });
  }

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

  set({ resultSaved: true, lastRun: rec, lastNewStickers: fresh });
}
