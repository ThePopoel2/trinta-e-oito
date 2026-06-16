"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ClubSeason, SeedPlayer, aggregateStrength, createRng, todayKey } from "@/engine";
import { useDraftStore } from "@/state/draftStore";
import { getLiarResult, saveLiarResult, LiarOutcome } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { displayName } from "@/lib/displayName";
import { fold } from "@/lib/fold";
import { openXShare } from "@/lib/shareX";
import { SITE_URL } from "@/lib/site";

const MAX_GUESSES = 2;

interface Board {
  answer: ClubSeason;
  impostor: SeedPlayer;
  lineup: SeedPlayer[];
}

/** Deterministic daily board: a real squad's top ten plus one impostor who
 * never played for that club, shuffled. Same for everyone. */
function buildBoard(clubSeasons: ClubSeason[], dateKey: string): Board | null {
  const rng = createRng(`liar:${dateKey}`);
  const candidates = clubSeasons
    .filter((c) => {
      if (c.players.length < 11) return false;
      const s = aggregateStrength(c.players);
      return (s.att + s.def) / 2 >= 73;
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  if (candidates.length < 2) return null;
  const answer = candidates[Math.floor(rng() * candidates.length)];

  // every name that ever wore this club's shirt, across all seasons
  const clubNames = new Set<string>();
  for (const cs of clubSeasons) {
    if (cs.clubName !== answer.clubName) continue;
    for (const p of cs.players) clubNames.add(fold(p.name));
  }

  let impostor: SeedPlayer | null = null;
  for (let tries = 0; tries < 200 && !impostor; tries++) {
    const other = candidates[Math.floor(rng() * candidates.length)];
    if (other.clubName === answer.clubName || other.league !== answer.league) continue;
    const pool = other.players.filter((p) => !clubNames.has(fold(p.name)) && p.rating.ovr >= 70);
    if (pool.length === 0) continue;
    impostor = pool[Math.floor(rng() * pool.length)];
  }
  if (!impostor) return null;

  const ten = [...answer.players].sort((a, b) => b.rating.ovr - a.rating.ovr).slice(0, 10);
  const lineup = [...ten, impostor];
  // seeded shuffle
  for (let i = lineup.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [lineup[i], lineup[j]] = [lineup[j], lineup[i]];
  }
  return { answer, impostor, lineup };
}

export default function LiarPage() {
  const today = todayKey();
  const { clubSeasons, dataLoaded, initData } = useDraftStore();
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const [tick, setTick] = useState(0);
  const [copied, setCopied] = useState(false);
  const prior = useClientValue<LiarOutcome | null>(() => getLiarResult(today), null, [today, tick]);

  useEffect(() => {
    initData();
  }, [initData]);

  const board = useMemo(() => (dataLoaded ? buildBoard(clubSeasons, today) : null), [clubSeasons, dataLoaded, today]);
  const over = Boolean(prior) || won || wrongIds.length >= MAX_GUESSES;
  const result: LiarOutcome | null = prior ?? (over ? { won, guesses: wrongIds.length + (won ? 1 : 0) } : null);

  function guess(p: SeedPlayer) {
    if (over || !board) return;
    if (p.id === board.impostor.id) {
      setWon(true);
      saveLiarResult(today, { won: true, guesses: wrongIds.length + 1 });
      setTick((t) => t + 1);
    } else {
      const w = [...wrongIds, p.id];
      setWrongIds(w);
      if (w.length >= MAX_GUESSES) {
        saveLiarResult(today, { won: false, guesses: w.length });
        setTick((t) => t + 1);
      }
    }
  }

  function shareText(): string {
    const o = result ?? { won, guesses: wrongIds.length };
    const squares = o.won ? `${"🟥".repeat(Math.max(0, o.guesses - 1))}🟩` : "🟥".repeat(MAX_GUESSES);
    return `Liar's XI · ${today}\n${squares}\n${SITE_URL}/liar`;
  }

  return (
    <div className="mx-auto max-w-md px-5 py-8">
      <p className="chip-skew bg-rust text-chalk">
        <span>Liar&apos;s XI · {today}</span>
      </p>
      <h1 className="mt-3 font-display text-2xl font-bold">One of them never played here</h1>
      <p className="mt-1 text-sm text-chalk-dim">
        {board ? (
          <>
            This is{" "}
            <span className="font-semibold text-chalk">
              {board.answer.clubName} {board.answer.seasonLabel}
            </span>{" "}
            — except one player, who never wore the shirt. {MAX_GUESSES} guesses.
          </>
        ) : (
          "Loading the record book…"
        )}
      </p>

      {board && (
        <ul className="mt-5 space-y-1.5">
          {board.lineup.map((p) => {
            const isImpostor = p.id === board.impostor.id;
            const wrong = wrongIds.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  onClick={() => guess(p)}
                  disabled={over || wrong}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    over && isImpostor
                      ? "bg-rust/20 ring-1 ring-rust"
                      : wrong
                      ? "bg-pitch-850 opacity-40"
                      : "bg-pitch-850 hover:bg-pitch-800"
                  }`}
                >
                  <span className="truncate">{displayName(p.name)}</span>
                  <span className="text-chalk-dim">{p.role ?? p.position}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {over && board && (
        <div className="reveal mt-6 rounded-2xl border border-pitch-600/70 bg-pitch-850 p-5 text-center">
          <div className={`font-display text-2xl font-bold ${result?.won ? "text-grass" : "text-rust"}`}>
            {result?.won ? "Caught him!" : "He got away"}
          </div>
          <p className="mt-1 text-sm text-chalk-dim">
            The impostor: <span className="font-semibold text-chalk">{displayName(board.impostor.name)}</span> — never
            played for {board.answer.clubName}.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <button
              onClick={() => {
                navigator.clipboard?.writeText(shareText()).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                });
              }}
              className="rounded-full bg-grass px-5 py-2 text-sm font-semibold text-pitch-900"
            >
              {copied ? "Copied ✓" : "Share"}
            </button>
            <button
              onClick={() => openXShare(shareText())}
              className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2 text-sm font-semibold text-chalk"
            >
              𝕏 Post
            </button>
          </div>
          <p className="mt-3 text-[11px] text-chalk-dim/60">New lineup tomorrow.</p>
        </div>
      )}

      <p className="mt-6 text-center text-xs text-chalk-dim">
        More dailies:{" "}
        <Link href="/daily" className="text-gold underline-offset-2 hover:underline">Liga do Dia</Link>
        {" · "}
        <Link href="/puzzle" className="text-grass underline-offset-2 hover:underline">Guess the XI</Link>
        {" · "}
        <Link href="/grid" className="text-grass underline-offset-2 hover:underline">Daily Grid</Link>
      </p>
    </div>
  );
}
