import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

/** Normalise "1995–96" / "1995-1996" / "1995" to "1995-96" style. */
function normSeason(s) {
  const m = s.replace(/[–—]/g, "-").match(/(\d{4})(?:-(\d{2,4}))?/);
  if (!m) return null;
  return m[2] ? `${m[1]}-${m[2].length === 4 ? m[2].slice(2) : m[2]}` : m[1];
}

/** Strip [[wiki|links]] and templates to plain text. */
function clean(s) {
  return s
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, "$1")
    .replace(/\[\[([^\]]*)\]\]/g, "$1")
    .replace(/\{\{[^}]*\}\}/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/'''?/g, "")
    .trim();
}

const num = (s) => {
  const n = parseInt(String(s).replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) ? n : null;
};

/**
 * Split a wikitext table row block into individual cell values.
 * Handles rowspan="N"| prefixes, inline || separators, and leading ! for headers.
 */
function splitCells(block) {
  // Split into lines and process each line
  const lines = block.split("\n");
  const cells = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("{|") || trimmed.startsWith("|}")) continue;

    if (trimmed.startsWith("!")) {
      // Header line: split on !! or ||
      const content = trimmed.replace(/^!+\s*/, "");
      const parts = content.split(/\s*(?:!!|\|\|)\s*/);
      for (const p of parts) cells.push(clean(p));
    } else if (trimmed.startsWith("|")) {
      // Data line: may contain multiple cells separated by ||
      const content = trimmed.replace(/^\|\s*/, "");

      // A cell may start with attributes like rowspan="2"| — strip them
      // Split on || first to get individual cells
      const parts = content.split(/\s*\|\|\s*/);
      for (const part of parts) {
        // Strip cell attributes (everything up to the last | before text)
        // e.g. "rowspan=\"2\"| West Ham" -> "West Ham"
        const stripped = part.replace(/^[^|]*\|\s*/, (match) => {
          // Only strip if the part before | looks like an attribute (has = or is rowspan/colspan)
          const attrPart = match.replace(/\|\s*$/, "").trim();
          if (/(?:rowspan|colspan|style|class|align|width|bgcolor)\s*=|^\s*$/.test(attrPart)) {
            return "";
          }
          return match;
        });
        cells.push(clean(stripped));
      }
    }
  }

  return cells.filter((c) => c.length > 0);
}

const HEADER_WORDS = /^(?:Division|League|Apps|Goals|Season|Club|Total|Nat(?:ionality)?|Pos(?:ition)?|Notes|Career|Ref)$/i;

/**
 * Parse a Wikipedia "Club career statistics" wikitable into per-season rows.
 * Handles rowspan'd club cells (the club carries down until a new one appears).
 * Returns { club, season, apps, goals, assists|null, cleanSheets|null }[].
 */
export function parseCareerStats(wikitext) {
  // Quick bail if no wikitable present
  if (!wikitext.includes("{|")) return [];

  const rows = [];
  let currentClub = null;

  for (const block of wikitext.split(/\n\|-/)) {
    const cells = splitCells(block);
    if (cells.length === 0) continue;

    // Skip pure header rows (all cells match header words)
    const allHeaders = cells.every((c) => HEADER_WORDS.test(c));
    if (allHeaders) continue;

    // Find the season cell index
    const seasonIdx = cells.findIndex((c) =>
      /^\d{4}([–—-]\d{2,4})?$/.test(c.replace(/\s/g, ""))
    );

    // Find a club cell: non-numeric, has letters, short enough, not a header word
    const clubCell = cells.find(
      (c) =>
        !/^\d/.test(c) &&
        /[A-Za-z]{3,}/.test(c) &&
        c.length < 50 &&
        !HEADER_WORDS.test(c)
    );

    // Update currentClub if we found one and it appears before the season
    if (clubCell && (seasonIdx === -1 || cells.indexOf(clubCell) < seasonIdx)) {
      currentClub = clubCell;
    }

    if (seasonIdx === -1) continue;

    const season = normSeason(cells[seasonIdx]);
    if (!season || !currentClub) continue;

    // Everything after the season cell: extract numerics for apps, goals, etc.
    const nums = cells
      .slice(seasonIdx + 1)
      .map(num)
      .filter((n) => n != null);

    if (nums.length < 2) continue;

    rows.push({
      club: currentClub,
      season,
      apps: nums[0],
      goals: nums[1],
      assists: null,
      cleanSheets: null,
    });
  }

  return rows;
}

const CACHE_DIR = join(process.cwd(), "pipeline", ".cache", "wiki");
const MIN_GAP_MS = 550;
let last = 0;

// default fetcher hits the MediaWiki API; swappable in tests
let fetcher = async (title) => {
  const wait = MIN_GAP_MS - (Date.now() - last);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();
  const url =
    "https://en.wikipedia.org/w/api.php?action=parse&prop=wikitext&format=json&formatversion=2&page=" +
    encodeURIComponent(title);
  const res = await fetch(url, { headers: { "User-Agent": "38nil-ratings/1.0 (https://38nil.app)" } });
  if (!res.ok) return "";
  const json = await res.json();
  return json?.parse?.wikitext ?? "";
};

export function _setFetcher(fn) {
  fetcher = fn;
}

/** Cached per-season stats for a Wikipedia article title. Returns [] on miss. */
export async function statsForTitle(title) {
  if (!title) return [];
  const safe = title.replace(/[^a-z0-9]+/gi, "_").slice(0, 100);
  const file = join(CACHE_DIR, `${safe}.json`);
  if (existsSync(file)) {
    try {
      return JSON.parse(readFileSync(file, "utf8"));
    } catch {
      /* fall through and refetch */
    }
  }
  const wikitext = await fetcher(title);
  const rows = parseCareerStats(wikitext);
  if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(file, JSON.stringify(rows));
  return rows;
}
