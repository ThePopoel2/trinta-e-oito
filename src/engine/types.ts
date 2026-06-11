export type Position = "GK" | "DEF" | "MID" | "FWD";

export interface PlayerRating {
  ovr: number; // 40..99
  att: number; // 0..100
  def: number; // 0..100
}

export interface SeedPlayer {
  id: string;
  name: string;
  position: Position; // primary line
  positions?: Position[]; // every line he genuinely played (career, primary first)
  role?: string; // display codes, e.g. "ST/RW"
  nationality: string;
  rating: PlayerRating;
}

/** Every line a player can occupy. */
export function linesOf(p: SeedPlayer): Position[] {
  return p.positions && p.positions.length > 0 ? p.positions : [p.position];
}

export interface ClubSeason {
  id: string; // e.g. "barcelona-2010-11"
  clubName: string;
  seasonLabel: string; // e.g. "2010-11"
  era: number; // decade bucket, e.g. 2010
  finalPosition: number;
  players: SeedPlayer[];
  league?: string; // e.g. "La Liga", "J1 League"
}

export interface FormationSlot {
  id: string; // "LB1", "CM2"...
  category: Position; // line (layout + eligibility)
  role: string; // the real position: LW, ST, RW, LB, CB, RB, CDM, CM, CAM, LM, RM, LWB, RWB, GK
}

export interface Formation {
  name: string; // "4-3-3"
  slots: FormationSlot[];
}

export interface DraftPick {
  slotId: string;
  player: SeedPlayer;
  fromClubSeasonId: string;
  clubName: string;
  era: number;
}

export interface DraftState {
  formation: Formation;
  picks: DraftPick[];
  rollsUsed: number;
  rerollsRemaining: number;
}

export interface TeamStrength {
  att: number; // 0..100
  def: number; // 0..100
}

export type DifficultyBand = "weak" | "mid" | "strong" | "titan";

export interface OpponentTeam {
  id: string;
  name: string;
  strength: TeamStrength;
  difficultyBand: DifficultyBand;
}

export interface MatchResult {
  homeId: string;
  awayId: string;
  homeGoals: number;
  awayGoals: number;
  outcome: "home" | "away" | "draw";
}

export interface StandingRow {
  teamId: string;
  teamName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
}

export type WinTier = "PERFECT" | "INVINCIBLE" | "CHAMPION" | "NONE";

export interface SeasonResult {
  standings: StandingRow[];
  yourTeamId: string;
  yourRow: StandingRow;
  results: MatchResult[];
  tier: WinTier;
}

export interface SimParams {
  base: number;
  gammaHome: number;
  k: number;
  rho: number;
  maxGoals: number;
}

export const DEFAULT_PARAMS: SimParams = {
  base: Math.log(1.35),
  gammaHome: 0.27,
  // Strength spread, Monte-Carlo-calibrated against the full ~4k-team bank *with the
  // boss-games draw* so an elite XI reaches PERFECT ~0.5-1% (rare) and Invincible ~15%.
  k: 2.0,
  rho: -0.06,
  maxGoals: 9,
};
