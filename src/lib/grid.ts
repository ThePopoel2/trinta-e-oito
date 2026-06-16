import { type ClubSeason, type SeedPlayer, createRng } from "@/engine";
import { clubSlug } from "@/lib/slug";
import { fold } from "@/lib/fold";
import { displayName } from "@/lib/displayName";

export interface GridIndex {
  playerClubs: Map<string, Set<string>>;   // player key -> club slugs
  clubMembers: Map<string, Set<string>>;   // club slug -> player keys
  nationOf: Map<string, string>;           // player key -> nationality
  display: Map<string, string>;            // player key -> display name
  topClub: Map<string, string>;            // player key -> label of best-rated club (autocomplete hint)
  rarity: Map<string, number>;             // player key -> 5..99
  clubLabel: Map<string, string>;          // club slug -> club name
  clubSeasonCount: Map<string, number>;    // club slug -> squad-seasons in data
  nationCount: Map<string, number>;        // nationality -> distinct players
}

const NO_NATION = new Set(["", "—", "-"]);

function bucket(m: Map<string, Set<string>>, k: string): Set<string> {
  let s = m.get(k);
  if (!s) { s = new Set(); m.set(k, s); }
  return s;
}

export function buildIndex(clubSeasons: ClubSeason[]): GridIndex {
  const playerClubs = new Map<string, Set<string>>();
  const clubMembers = new Map<string, Set<string>>();
  const nationOf = new Map<string, string>();
  const display = new Map<string, string>();
  const topClub = new Map<string, string>();
  const clubLabel = new Map<string, string>();
  const clubSeasonCount = new Map<string, number>();
  const maxSl = new Map<string, number>();
  const bestOvr = new Map<string, number>();

  for (const cs of clubSeasons) {
    const slug = clubSlug(cs.clubName);
    if (!slug) continue;
    clubLabel.set(slug, cs.clubName);
    clubSeasonCount.set(slug, (clubSeasonCount.get(slug) ?? 0) + 1);
    for (const p of cs.players) {
      const key = fold(p.name);
      if (!key) continue;
      bucket(playerClubs, key).add(slug);
      bucket(clubMembers, slug).add(key);
      if (!NO_NATION.has(p.nationality)) nationOf.set(key, p.nationality);

      const prev = display.get(key);
      if (!prev || p.name.normalize("NFD").length > prev.normalize("NFD").length) display.set(key, p.name);

      const sl = (p as SeedPlayer & { sl?: number }).sl;
      if (sl != null && sl > (maxSl.get(key) ?? -1)) maxSl.set(key, sl);
      if (p.rating.ovr > (bestOvr.get(key) ?? -1)) {
        bestOvr.set(key, p.rating.ovr);
        topClub.set(key, cs.clubName);
      }
    }
  }

  for (const [key, name] of display) display.set(key, displayName(name));

  const rarity = new Map<string, number>();
  for (const key of playerClubs.keys()) rarity.set(key, rarityPoints(maxSl.get(key), bestOvr.get(key) ?? 60));

  const nationCount = new Map<string, number>();
  for (const nat of nationOf.values()) nationCount.set(nat, (nationCount.get(nat) ?? 0) + 1);

  return { playerClubs, clubMembers, nationOf, display, topClub, rarity, clubLabel, clubSeasonCount, nationCount };
}

export type GridCol =
  | { kind: "club"; slug: string; label: string }
  | { kind: "nation"; nation: string; label: string };

/** Does this player satisfy the row club AND the column criterion? */
export function cellMatch(index: GridIndex, key: string, rowSlug: string, col: GridCol): boolean {
  const clubs = index.playerClubs.get(key);
  if (!clubs || !clubs.has(rowSlug)) return false;
  return col.kind === "club" ? clubs.has(col.slug) : index.nationOf.get(key) === col.nation;
}

/** How many players in our data satisfy this cell (for solvability checks). */
export function cellCount(index: GridIndex, rowSlug: string, col: GridCol): number {
  const members = index.clubMembers.get(rowSlug);
  if (!members) return 0;
  let n = 0;
  for (const key of members) if (cellMatch(index, key, rowSlug, col)) n++;
  return n;
}

/** Map a player's fame to 1..99 rarity points: obscure scores high, famous low.
 *  `sl` = Wikipedia sitelinks (more sitelinks = more famous). When absent
 *  (curated squads, data gaps) fall back to a rating proxy so every valid
 *  answer still scores deterministically. */
export function rarityPoints(sl: number | undefined, ovr: number): number {
  if (sl != null && sl > 0) {
    const pts = Math.round(99 - 14 * Math.log2(sl + 1));
    return Math.max(5, Math.min(99, pts));
  }
  return Math.max(5, Math.min(60, Math.round(110 - ovr)));
}

export interface GridClue { slug: string; label: string }

export interface DailyGrid {
  dateKey: string;
  rows: GridClue[]; // 3 clubs
  cols: GridCol[];  // 3 clubs or nations
}

export interface GenerateOpts {
  minClubSeasons?: number;   // min squad-seasons for a row/club-column club (default 6)
  minNationPlayers?: number; // min players for a nationality column (default 25)
  minCell?: number;          // min valid players per cell (default 2)
  tries?: number;            // row-triple attempts (default 400)
  rowPoolSize?: number;      // pick rows from the top-N most-represented clubs (default 80)
}

/** True iff every cell of the grid has >= minCell valid players in our data. */
export function gridSolvable(index: GridIndex, grid: DailyGrid, minCell = 2): boolean {
  if (grid.rows.length !== 3 || grid.cols.length !== 3) return false;
  return grid.rows.every((r) => grid.cols.every((c) => cellCount(index, r.slug, c) >= minCell));
}

export function generateGrid(index: GridIndex, dateKey: string, opts: GenerateOpts = {}): DailyGrid {
  const minClubSeasons = opts.minClubSeasons ?? 6;
  const minNationPlayers = opts.minNationPlayers ?? 25;
  const minCell = opts.minCell ?? 2;
  const tries = opts.tries ?? 400;
  const rowPoolSize = opts.rowPoolSize ?? 80;

  // Clubs eligible as rows / club-columns, most-represented first (bigger rosters
  // => more intersections => solvable, and more recognizable for players).
  const clubsByCount = [...index.clubSeasonCount.entries()]
    .filter(([, n]) => n >= minClubSeasons)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([slug]) => slug);
  const rowPool = clubsByCount.slice(0, Math.max(3, rowPoolSize));
  const nations = [...index.nationCount.entries()]
    .filter(([, n]) => n >= minNationPlayers)
    .map(([nat]) => nat)
    .sort();

  const rng = createRng(`grid:${dateKey}`);
  const pick = <T,>(a: T[]): T => a[Math.floor(rng() * a.length)];
  const pickDistinct = <T,>(a: T[], n: number): T[] => {
    const out: T[] = [];
    for (let g = 0; out.length < n && g < 1000; g++) {
      const x = pick(a);
      if (!out.includes(x)) out.push(x);
    }
    return out;
  };
  const colClearsRows = (col: GridCol, rows: string[]) =>
    rows.every((r) => cellCount(index, r, col) >= minCell);

  let best: DailyGrid = { dateKey, rows: [], cols: [] };
  let bestScore = -1;

  for (let t = 0; t < tries && rowPool.length >= 3; t++) {
    const rowSlugs = pickDistinct(rowPool, 3);
    if (rowSlugs.length < 3) break;
    const rowSet = new Set(rowSlugs);
    const rows: GridClue[] = rowSlugs.map((slug) => ({ slug, label: index.clubLabel.get(slug)! }));

    // every column (club not in the rows, or nationality) that clears all 3 rows
    const validCols: GridCol[] = [];
    for (const slug of clubsByCount) {
      if (rowSet.has(slug)) continue;
      const col: GridCol = { kind: "club", slug, label: index.clubLabel.get(slug)! };
      if (colClearsRows(col, rowSlugs)) validCols.push(col);
    }
    for (const nat of nations) {
      const col: GridCol = { kind: "nation", nation: nat, label: nat };
      if (colClearsRows(col, rowSlugs)) validCols.push(col);
    }

    if (validCols.length >= 3) {
      // any 3 distinct valid columns => all 9 cells are solvable by construction
      return { dateKey, rows, cols: pickDistinct(validCols, 3) };
    }
    if (validCols.length > bestScore) {
      bestScore = validCols.length;
      best = { dateKey, rows, cols: validCols.slice(0, 3) };
    }
  }
  return best; // unreachable in practice; cols may be < 3 -> page guards via gridSolvable
}

export interface Suggestion { key: string; display: string; hint: string }

export function searchPlayers(index: GridIndex, query: string, limit = 8): Suggestion[] {
  const q = fold(query.trim());
  if (q.length < 2) return [];
  const out: Suggestion[] = [];
  for (const [key, name] of index.display) {
    if (!key.includes(q)) continue;
    out.push({ key, display: name, hint: index.topClub.get(key) ?? index.nationOf.get(key) ?? "" });
  }
  out.sort((a, b) => {
    const ap = fold(a.display).startsWith(q) ? 0 : 1;
    const bp = fold(b.display).startsWith(q) ? 0 : 1;
    return ap - bp || a.display.length - b.display.length;
  });
  return out.slice(0, limit);
}
