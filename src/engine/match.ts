import { MatchResult, SimParams, TeamStrength } from "./types";

function factorial(n: number): number {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

export function poissonPmf(k: number, lambda: number): number {
  return (Math.exp(-lambda) * Math.pow(lambda, k)) / factorial(k);
}

export function dixonColesTau(
  x: number,
  y: number,
  lambda: number,
  mu: number,
  rho: number
): number {
  if (x === 0 && y === 0) return 1 - lambda * mu * rho;
  if (x === 0 && y === 1) return 1 + lambda * rho;
  if (x === 1 && y === 0) return 1 + mu * rho;
  if (x === 1 && y === 1) return 1 - rho;
  return 1;
}

export function strengthToLambdas(
  home: TeamStrength,
  away: TeamStrength,
  p: SimParams
): { lambda: number; mu: number } {
  const a = (att: number) => (p.k * (att - 50)) / 50;
  const d = (def: number) => (p.k * (def - 50)) / 50;
  const lambda = Math.exp(p.base + p.gammaHome + a(home.att) - d(away.def));
  const mu = Math.exp(p.base + a(away.att) - d(home.def));
  return { lambda, mu };
}

/** Normalized P(home=x, away=y) matrix with Dixon-Coles low-score correction. */
export function scoreMatrix(lambda: number, mu: number, p: SimParams): number[][] {
  const n = p.maxGoals;
  const m: number[][] = [];
  let total = 0;
  for (let x = 0; x <= n; x++) {
    m[x] = [];
    for (let y = 0; y <= n; y++) {
      const v =
        poissonPmf(x, lambda) *
        poissonPmf(y, mu) *
        Math.max(0, dixonColesTau(x, y, lambda, mu, p.rho));
      m[x][y] = v;
      total += v;
    }
  }
  for (let x = 0; x <= n; x++) for (let y = 0; y <= n; y++) m[x][y] /= total;
  return m;
}

/** One uniform per match: inverse-transform sample of the flattened matrix. */
export function sampleScore(matrix: number[][], u: number): { home: number; away: number } {
  let cum = 0;
  for (let x = 0; x < matrix.length; x++) {
    for (let y = 0; y < matrix[x].length; y++) {
      cum += matrix[x][y];
      if (u < cum) return { home: x, away: y };
    }
  }
  const last = matrix.length - 1;
  return { home: last, away: matrix[last].length - 1 };
}

export function simulateMatch(
  homeId: string,
  awayId: string,
  home: TeamStrength,
  away: TeamStrength,
  p: SimParams,
  u: number
): MatchResult {
  const { lambda, mu } = strengthToLambdas(home, away, p);
  const { home: homeGoals, away: awayGoals } = sampleScore(scoreMatrix(lambda, mu, p), u);
  const outcome =
    homeGoals > awayGoals ? "home" : homeGoals < awayGoals ? "away" : "draw";
  return { homeId, awayId, homeGoals, awayGoals, outcome };
}
