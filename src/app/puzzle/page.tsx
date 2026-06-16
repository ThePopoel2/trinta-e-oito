"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ClubSeason, aggregateStrength, createRng, todayKey } from "@/engine";
import { useDraftStore } from "@/state/draftStore";
import { getPuzzleResult, savePuzzleResult, PuzzleOutcome } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { fold } from "@/lib/fold";
import { openXShare } from "@/lib/shareX";
import { SITE_URL } from "@/lib/site";

const MAX_WRONG = 7;
const START_REVEALED = 3;

/** Deterministic daily pick from recognizable squads (everyone gets the same one). */
function pickDaily(clubSeasons: ClubSeason[], dateKey: string): ClubSeason | null {
  const candidates = clubSeasons
    .filter((c) => {
      if (c.players.length < 11) return false;
      const s = aggregateStrength(c.players);
      return (s.att + s.def) / 2 >= 74;
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  if (candidates.length === 0) return null;
  return candidates[Math.floor(createRng(`puzzle:${dateKey}`)() * candidates.length)];
}

export default function PuzzlePage() {
  const today = todayKey();
  const { clubSeasons, dataLoaded, initData } = useDraftStore();
  const [wrong, setWrong] = useState(0);
  const [won, setWon] = useState(false);
  const [guess, setGuess] = useState("");
  const [finishedTick, setFinishedTick] = useState(0);
  const [copied, setCopied] = useState(false);
  const prior = useClientValue<PuzzleOutcome | null>(() => getPuzzleResult(today), null, [today, finishedTick]);

  useEffect(() => {
    initData();
  }, [initData]);

  const answer = useMemo(() => (dataLoaded ? pickDaily(clubSeasons, today) : null), [clubSeasons, dataLoaded, today]);

  const revealedPlayers = useMemo(() => {
    if (!answer) return [];
    const sorted = [...answer.players].sort((a, b) => a.rating.ovr - b.rating.ovr);
    const n = Math.min(sorted.length, START_REVEALED + wrong + (prior || won ? sorted.length : 0));
    return sorted.slice(0, n);
  }, [answer, wrong, prior, won]);

  const suggestions = useMemo(() => {
    const q = fold(guess.trim());
    if (q.length < 3 || !dataLoaded) return [];
    const seen = new Set<string>();
    const out: ClubSeason[] = [];
    for (const c of clubSeasons) {
      const label = fold(`${c.clubName} ${c.seasonLabel}`);
      if (!label.includes(q) || seen.has(c.id)) continue;
      seen.add(c.id);
      out.push(c);
      if (out.length >= 8) break;
    }
    return out;
  }, [clubSeasons, guess, dataLoaded]);

  const over = Boolean(prior) || won || wrong >= MAX_WRONG;

  function submit(c: ClubSeason) {
    if (over || !answer) return;
    if (c.id === answer.id) {
      setWon(true);
      savePuzzleResult(today, { won: true, guesses: wrong + 1 });
      setFinishedTick((t) => t + 1);
    } else {
      const w = wrong + 1;
      setWrong(w);
      setGuess("");
      if (w >= MAX_WRONG) {
        savePuzzleResult(today, { won: false, guesses: w });
        setFinishedTick((t) => t + 1);
      }
    }
  }

  function shareText(): string {
    const o = prior ?? { won, guesses: won ? wrong + 1 : wrong };
    const squares = o.won ? `${"🟥".repeat(o.guesses - 1)}🟩` : "🟥".repeat(MAX_WRONG);
    return `Guess the XI · ${today}\n${squares}\n${SITE_URL}/puzzle`;
  }

  function share() {
    navigator.clipboard?.writeText(shareText()).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="mx-auto max-w-md px-5 py-8">
      <p className="chip-skew bg-grass text-pitch-900">
        <span>Guess the XI · {today}</span>
      </p>
      <h1 className="mt-3 font-display text-2xl font-bold">Whose squad is this?</h1>
      <p className="mt-1 text-sm text-chalk-dim">
        Players reveal weakest-first. Every wrong guess shows one more. {MAX_WRONG} misses and it&apos;s gone.
      </p>

      {!dataLoaded ? (
        <p className="mt-6 text-sm text-chalk-dim">Loading the record book…</p>
      ) : !answer ? (
        <p className="mt-6 text-sm text-rust">Could not pick a puzzle today.</p>
      ) : (
        <>
          <ul className="mt-5 space-y-1.5">
            {revealedPlayers.map((p, i) => (
              <li
                key={p.id}
                className="reveal flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                <span className="truncate">{p.name}</span>
                <span className="text-chalk-dim">{p.position}</span>
              </li>
            ))}
            {!over &&
              Array.from({ length: Math.max(0, answer.players.length - revealedPlayers.length) }).map((_, i) => (
                <li key={`h-${i}`} className="rounded-lg border border-dashed border-pitch-600/50 px-3 py-2 text-sm text-chalk-dim/40">
                  ?
                </li>
              ))}
          </ul>

          {over ? (
            <div className="reveal mt-6 rounded-2xl border border-pitch-600/70 bg-pitch-850 p-5 text-center">
              <div className={`font-display text-2xl font-bold ${(prior?.won ?? won) ? "text-grass" : "text-rust"}`}>
                {(prior?.won ?? won) ? "Got it!" : "Not today"}
              </div>
              <p className="mt-1 text-sm text-chalk-dim">
                It was <span className="font-semibold text-chalk">{answer.clubName} {answer.seasonLabel}</span> ({answer.league}).
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <button onClick={share} className="rounded-full bg-grass px-5 py-2 text-sm font-semibold text-pitch-900">
                  {copied ? "Copied ✓" : "Share"}
                </button>
                <button
                  onClick={() => openXShare(shareText())}
                  className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2 text-sm font-semibold text-chalk"
                >
                  𝕏 Post
                </button>
              </div>
              <p className="mt-3 text-[11px] text-chalk-dim/60">
                New squad tomorrow. Meanwhile:{" "}
                <Link href="/liar" className="text-rust underline-offset-2 hover:underline">
                  Liar&apos;s XI
                </Link>
                {" · "}
                <Link href="/grid" className="text-grass underline-offset-2 hover:underline">
                  Daily Grid →
                </Link>
              </p>
            </div>
          ) : (
            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between text-[11px] uppercase tracking-wider text-chalk-dim">
                <span>Your guess</span>
                <span className="tnum">
                  {MAX_WRONG - wrong} guess{MAX_WRONG - wrong === 1 ? "" : "es"} left
                </span>
              </div>
              <input
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                placeholder="Club name…"
                className="w-full rounded-xl bg-pitch-700 px-4 py-3 text-chalk outline-none ring-1 ring-pitch-600 focus:ring-grass/60"
              />
              {suggestions.length > 0 && (
                <ul className="mt-1.5 overflow-hidden rounded-xl border border-pitch-600/60">
                  {suggestions.map((c) => (
                    <li key={c.id}>
                      <button
                        onClick={() => submit(c)}
                        className="w-full bg-pitch-850 px-4 py-2.5 text-left text-sm hover:bg-pitch-800"
                      >
                        {c.clubName} <span className="text-chalk-dim">{c.seasonLabel} · {c.league}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
