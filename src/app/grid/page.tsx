"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { todayKey } from "@/engine";
import { useDraftStore } from "@/state/draftStore";
import {
  buildIndex, generateGrid, cellMatch, gridSolvable, searchPlayers,
  type GridIndex, type DailyGrid, type Suggestion,
} from "@/lib/grid";
import { getGridResult, saveGridResult, type GridOutcome } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { openXShare } from "@/lib/shareX";
import { flagOf } from "@/lib/flags";
import { SITE_URL } from "@/lib/site";

const MAX_GUESSES = 9;

interface Filled { key: string; display: string; points: number }

function colLabel(c: DailyGrid["cols"][number]): string {
  return c.kind === "nation" ? `${flagOf(c.nation)} ${c.label}`.trim() : c.label;
}

export default function GridPage() {
  const today = todayKey();
  const { clubSeasons, dataLoaded, initData } = useDraftStore();
  const [filled, setFilled] = useState<Record<number, Filled>>({});
  const [guesses, setGuesses] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [tick, setTick] = useState(0);
  const [copied, setCopied] = useState(false);
  const prior = useClientValue<GridOutcome | null>(() => getGridResult(today), null, [today, tick]);

  useEffect(() => { initData(); }, [initData]);

  const index = useMemo<GridIndex | null>(() => (dataLoaded ? buildIndex(clubSeasons) : null), [clubSeasons, dataLoaded]);
  const grid = useMemo<DailyGrid | null>(() => (index ? generateGrid(index, today) : null), [index, today]);
  const solvable = useMemo(() => (index && grid ? gridSolvable(index, grid) : false), [index, grid]);

  const filledCount = Object.keys(filled).length;
  const score = Object.values(filled).reduce((s, f) => s + f.points, 0);
  const usedKeys = useMemo(() => new Set(Object.values(filled).map((f) => f.key)), [filled]);
  const sessionOver = filledCount >= 9 || guesses >= MAX_GUESSES;
  const over = Boolean(prior) || sessionOver;

  const suggestions = useMemo<Suggestion[]>(
    () => (index && active != null ? searchPlayers(index, query) : []),
    [index, active, query],
  );

  function choose(cell: number, s: Suggestion) {
    if (over || !grid || !index || filled[cell]) return;
    const row = grid.rows[Math.floor(cell / 3)];
    const col = grid.cols[cell % 3];
    const ok = !usedKeys.has(s.key) && cellMatch(index, s.key, row.slug, col);
    const nextGuesses = guesses + 1;
    const nextFilled = ok
      ? { ...filled, [cell]: { key: s.key, display: s.display, points: index.rarity.get(s.key) ?? 0 } }
      : filled;

    setGuesses(nextGuesses);
    if (ok) setFilled(nextFilled);
    setActive(null);
    setQuery("");

    const nextCount = Object.keys(nextFilled).length;
    if (!prior && (nextCount >= 9 || nextGuesses >= MAX_GUESSES)) {
      const nextScore = Object.values(nextFilled).reduce((sum, f) => sum + f.points, 0);
      const map = Array.from({ length: 9 }, (_, i) => Boolean(nextFilled[i]));
      saveGridResult(today, { filled: nextCount, score: nextScore, map });
      setTick((t) => t + 1);
    }
  }

  function resultMap(): boolean[] {
    return prior?.map ?? Array.from({ length: 9 }, (_, i) => Boolean(filled[i]));
  }
  function shareText(): string {
    const m = resultMap();
    const f = prior?.filled ?? filledCount;
    const sc = prior?.score ?? score;
    const rows = [0, 1, 2].map((r) => [0, 1, 2].map((c) => (m[r * 3 + c] ? "🟩" : "⬜")).join("")).join("\n");
    return `38-0 Grid · ${today}\n${rows}\n${f}/9 · ${sc} pts\n${SITE_URL}/grid`;
  }
  function copy() {
    navigator.clipboard?.writeText(shareText()).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  const guessesLeft = MAX_GUESSES - guesses;

  return (
    <div className="mx-auto max-w-md px-5 py-8">
      <p className="chip-skew bg-grass text-pitch-900"><span>Daily Grid · {today}</span></p>
      <h1 className="mt-3 font-display text-2xl font-bold">Immaculate Grid</h1>
      <p className="mt-1 text-sm text-chalk-dim">
        Name a player for each square — he must have played for the row club <em>and</em> match the column. Nine guesses.
      </p>

      {!grid && <p className="mt-6 text-sm text-chalk-dim">Loading the record book…</p>}

      {grid && solvable && !prior && (
        <>
          <div className="mt-5 grid grid-cols-4 gap-1.5 text-center text-xs">
            <div />
            {grid.cols.map((c) => (
              <div key={c.kind === "club" ? c.slug : c.nation} className="flex items-center justify-center rounded-md bg-pitch-800 px-1 py-2 font-semibold leading-tight">
                {colLabel(c)}
              </div>
            ))}
            {grid.rows.map((row, r) => (
              <div key={row.slug} className="contents">
                <div className="flex items-center justify-center rounded-md bg-pitch-800 px-1 py-2 font-semibold leading-tight">
                  {row.label}
                </div>
                {grid.cols.map((_, c) => {
                  const cell = r * 3 + c;
                  const f = filled[cell];
                  return (
                    <button
                      key={cell}
                      onClick={() => !over && !f && setActive(cell)}
                      disabled={over || Boolean(f)}
                      className={`flex aspect-square flex-col items-center justify-center rounded-md p-1 leading-tight transition-colors ${
                        f ? "bg-grass/20 ring-1 ring-grass" : active === cell ? "bg-pitch-700 ring-1 ring-gold" : "bg-pitch-850 hover:bg-pitch-800"
                      }`}
                    >
                      {f ? (
                        <>
                          <span className="line-clamp-2 text-[10px] font-medium">{f.display}</span>
                          <span className="mt-0.5 text-[10px] text-grass">+{f.points}</span>
                        </>
                      ) : (
                        <span className="text-chalk-dim/50">＋</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-chalk-dim">
            <span>{filledCount}/9 filled · {score} pts</span>
            <span className="tnum">{guessesLeft} guess{guessesLeft === 1 ? "" : "es"} left</span>
          </div>

          {active != null && !over && (
            <div className="mt-3 rounded-xl border border-pitch-600/70 bg-pitch-850 p-3">
              <p className="mb-2 text-xs text-chalk-dim">
                {grid.rows[Math.floor(active / 3)].label} <span className="text-chalk-dim/50">×</span> {colLabel(grid.cols[active % 3])}
              </p>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a player…"
                className="w-full rounded-lg bg-pitch-900 px-3 py-2 text-sm outline-none ring-1 ring-pitch-600 focus:ring-grass"
              />
              {suggestions.length > 0 && (
                <ul className="mt-2 max-h-56 space-y-1 overflow-auto">
                  {suggestions.map((s) => (
                    <li key={s.key}>
                      <button
                        onClick={() => choose(active, s)}
                        disabled={usedKeys.has(s.key)}
                        className="flex w-full items-center justify-between rounded-lg bg-pitch-800 px-3 py-2 text-left text-sm hover:bg-pitch-700 disabled:opacity-40"
                      >
                        <span className="truncate">{s.display}</span>
                        <span className="ml-2 shrink-0 text-xs text-chalk-dim">{usedKeys.has(s.key) ? "used" : s.hint}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button onClick={() => { setActive(null); setQuery(""); }} className="mt-2 text-xs text-chalk-dim hover:text-chalk">
                Cancel
              </button>
            </div>
          )}
        </>
      )}

      {(prior || (sessionOver && solvable)) && grid && (
        <div className="reveal mt-6 rounded-2xl border border-pitch-600/70 bg-pitch-850 p-5 text-center">
          <div className="font-display text-2xl font-bold text-grass">{prior?.filled ?? filledCount}/9</div>
          <p className="mt-1 text-sm text-chalk-dim">{prior?.score ?? score} rarity points</p>
          <pre className="mx-auto mt-3 w-max text-lg leading-tight">{resultMap().map((v, i) => (v ? "🟩" : "⬜") + ((i + 1) % 3 === 0 && i < 8 ? "\n" : "")).join("")}</pre>
          <div className="mt-4 flex justify-center gap-2">
            <button onClick={copy} className="rounded-full bg-grass px-5 py-2 text-sm font-semibold text-pitch-900">
              {copied ? "Copied ✓" : "Share"}
            </button>
            <button onClick={() => openXShare(shareText())} className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2 text-sm font-semibold text-chalk">
              𝕏 Post
            </button>
          </div>
          <p className="mt-3 text-[11px] text-chalk-dim/60">New grid tomorrow.</p>
        </div>
      )}

      {grid && !solvable && !prior && (
        <p className="mt-6 text-center text-sm text-chalk-dim">
          Couldn&apos;t assemble today&apos;s grid from our data. Try another daily below.
        </p>
      )}

      <p className="mt-6 text-center text-[11px] leading-relaxed text-chalk-dim/70">
        Answers come from the 38-0 database (~25 kept players per squad-season), so it&apos;s our own universe — some real-world answers won&apos;t be in here.
      </p>

      <p className="mt-4 text-center text-xs text-chalk-dim">
        More dailies:{" "}
        <Link href="/daily" className="text-gold underline-offset-2 hover:underline">Liga do Dia</Link>
        {" · "}
        <Link href="/puzzle" className="text-grass underline-offset-2 hover:underline">Guess the XI</Link>
        {" · "}
        <Link href="/liar" className="text-rust underline-offset-2 hover:underline">Liar&apos;s XI</Link>
      </p>
    </div>
  );
}
