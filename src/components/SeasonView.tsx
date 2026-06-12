"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  buildTimeline,
  createRng,
  GoalEvent,
  MatchdayResult,
  SeedPlayer,
  Tactic,
  TACTIC_INFO,
  applyTactic,
  prestigeScore,
  teamStrengthFromDraft,
  createSeasonRun,
  playRound,
  finishRun,
  simulateMatch,
  DEFAULT_PARAMS,
} from "@/engine";
import { useDraftStore } from "@/state/draftStore";
import { getFounder, getClub, getRuns } from "@/state/storage";
import { encodeChallenge, ChallengePayload } from "@/lib/challenge";
import { openXShare } from "@/lib/shareX";
import { shareCard } from "@/lib/sharecard";
import { todayKey } from "@/engine";
import { playFanfare } from "@/lib/sound";
import { yourMatchTimeline } from "@/engine";
import { SITE_URL } from "@/lib/site";
import { Tracker38, TrackerCell } from "./Tracker38";
import { LeagueTable } from "./LeagueTable";
import { LiveMatch } from "./LiveMatch";

const TIER = {
  PERFECT: { label: "PERFECT", sub: "38 wins. 0 losses. 0 draws.", cls: "text-gold" },
  INVINCIBLE: { label: "INVINCIBLE", sub: "Unbeaten across the whole season.", cls: "text-chalk" },
  CHAMPION: { label: "CHAMPION", sub: "Top of the table.", cls: "text-grass" },
  NONE: { label: "Season over", sub: "Not this time. Roll again.", cls: "text-chalk-dim" },
} as const;

interface OtherGoal {
  minute: number;
  text: string;
}
interface Live {
  round: number;
  events: GoalEvent[];
  youSide: "home" | "away";
  oppName: string;
  others: OtherGoal[];
}

/** Eased count-up for the prestige reveal. */
function useCountUp(target: number, ms = 900): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (target <= 0) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return target > 0 ? v : 0;
}

export function SeasonView() {
  const {
    run, draft, clubSeasons, mode, duel, tactic, tacticLog, opponentBank, lastRun, budget, challengeGhost, lastNewStickers,
    setTactic, playNext, playRemaining, reset, nextDuelTurn,
  } = useDraftStore();

  const [shown, setShown] = useState(() => run?.matchdays.length ?? 0);
  const [live, setLive] = useState<Live | null>(null);
  const [intro, setIntro] = useState(false);
  const [clock, setClock] = useState(0);
  const [autoplay, setAutoplay] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [copied, setCopied] = useState(false);

  // playback speed survives between sessions
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const s = Number(localStorage.getItem("t38.speed"));
        if (s === 2 || s === 4) setSpeed(s);
      } catch {
        /* ignore */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);
  function changeSpeed(s: number) {
    setSpeed(s);
    try {
      localStorage.setItem("t38.speed", String(s));
    } catch {
      /* ignore */
    }
  }
  const [chCopied, setChCopied] = useState(false);
  const [verified, setVerified] = useState<boolean | null>(null);

  const playersById = useMemo(() => new Map(clubSeasons.map((c) => [c.id, c.players])), [clubSeasons]);
  const yourPlayers = useMemo<SeedPlayer[]>(() => draft.picks.map((p) => p.player), [draft.picks]);
  const squadStrength = useMemo(() => {
    const s = teamStrengthFromDraft(draft.picks);
    return Math.round((s.att + s.def) / 2);
  }, [draft.picks]);

  const total = run?.schedule.length ?? 38;
  const computed = run?.matchdays.length ?? 0;
  const youId = run?.yourTeamId ?? "you";
  const done = shown >= total;
  const final = useMemo(() => (run && computed >= total ? finishRun(run) : null), [run, computed, total]);
  const prestige = lastRun?.prestige ?? (final ? prestigeScore(final.tier, final.yourRow.points, squadStrength) : 0);
  const prestigeShown = useCountUp(done ? prestige : 0);

  // challenge mode: bonus head-to-head vs the challenger's ghost strength
  const h2h = useMemo(() => {
    if (mode !== "challenge" || !challengeGhost || !done || !run) return null;
    const my = teamStrengthFromDraft(draft.picks);
    return simulateMatch(
      "you",
      "ghost",
      my,
      { att: challengeGhost.att, def: challengeGhost.def },
      DEFAULT_PARAMS,
      createRng(`${run.seed}:h2h`)()
    );
  }, [mode, challengeGhost, done, run, draft.picks]);

  const animate = useCallback(
    (md: MatchdayResult) => {
      if (!run) return;
      const m = md.yourMatch;
      const youHome = m.homeId === youId;
      const oppId = youHome ? m.awayId : m.homeId;
      const opp = playersById.get(oppId) ?? [];
      // canonical timeline: same seeds the Golden Boot tally replays later
      const events = yourMatchTimeline(md.round, m, youId, yourPlayers, opp);

      // around the grounds: synthesize goal moments for the other nine fixtures
      const others: OtherGoal[] = [];
      for (const om of md.matches) {
        if (om.homeId === youId || om.awayId === youId) continue;
        const hP = playersById.get(om.homeId) ?? [];
        const aP = playersById.get(om.awayId) ?? [];
        const evs = buildTimeline(om.homeGoals, om.awayGoals, hP, aP, createRng(`tlx:${md.round}:${om.homeId}:${om.awayId}`));
        let h = 0;
        let a = 0;
        for (const e of evs) {
          if (e.side === "home") h++;
          else a++;
          others.push({
            minute: e.minute,
            text: `${run.nameById[om.homeId]} ${h}-${a} ${run.nameById[om.awayId]} · ${e.scorer} ${e.minute}'`,
          });
        }
      }
      others.sort((x, y) => x.minute - y.minute);

      setLive({ round: md.round, events, youSide: youHome ? "home" : "away", oppName: run.nameById[oppId] ?? oppId, others });
      setIntro(true);
      setClock(0);
    },
    [run, youId, playersById, yourPlayers]
  );

  const kickNext = useCallback(() => {
    if (!run) return;
    if (computed > shown) {
      animate(run.matchdays[shown]); // round already computed (e.g. resumed) — just animate
      return;
    }
    const md = playNext();
    if (md) animate(md);
  }, [run, computed, shown, playNext, animate]);

  // trophy fanfare when the season ends with silverware
  useEffect(() => {
    if (done && final && final.tier !== "NONE") playFanfare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // the VS intro card holds the kickoff for a beat
  useEffect(() => {
    if (!intro) return;
    const t = setTimeout(() => setIntro(false), 1150);
    return () => clearTimeout(t);
  }, [intro]);

  // clock 0 -> 90 (waits for the intro card)
  useEffect(() => {
    if (!live || intro || clock >= 90) return;
    const t = setTimeout(() => setClock((c) => Math.min(90, c + 1)), (autoplay ? 24 : 48) / speed);
    return () => clearTimeout(t);
  }, [live, intro, clock, autoplay, speed]);

  // commit a finished match (brief full-time pause)
  useEffect(() => {
    if (!live || clock < 90) return;
    const t = setTimeout(() => {
      setShown((s) => {
        if (s + 1 >= total) setAutoplay(false);
        return s + 1;
      });
      setLive(null);
    }, 450);
    return () => clearTimeout(t);
  }, [live, clock, total]);

  // auto-play chains into the next match
  useEffect(() => {
    if (!autoplay || live || shown >= total) return;
    const t = setTimeout(kickNext, 650);
    return () => clearTimeout(t);
  }, [autoplay, live, shown, total, kickNext]);

  if (!run) return null;

  const cells: TrackerCell[] = run.schedule.map((_, i) => {
    if (i >= shown) return { r: null };
    const m = run.matchdays[i].yourMatch;
    const youHome = m.homeId === youId;
    const won = (youHome && m.outcome === "home") || (!youHome && m.outcome === "away");
    const r: TrackerCell["r"] = won ? "W" : m.outcome === "draw" ? "D" : "L";
    const opp = run.nameById[youHome ? m.awayId : m.homeId];
    const score = youHome ? `${m.homeGoals}-${m.awayGoals}` : `${m.awayGoals}-${m.homeGoals}`;
    return { r, title: `MD${i + 1}: ${score} vs ${opp}` };
  });

  const snap = shown > 0 ? run.matchdays[shown - 1] : null;
  const yourRow = snap?.standings.find((s) => s.teamId === youId);
  const pos = snap ? snap.standings.findIndex((s) => s.teamId === youId) + 1 : null;
  const perfectAlive = !yourRow || (yourRow.lost === 0 && yourRow.drawn === 0);
  const tier = final ? TIER[final.tier] : TIER.NONE;

  function shareText(): string | null {
    if (!final) return null;
    const grid = run!.matchdays.map((md) => {
      const m = md.yourMatch;
      const h = m.homeId === youId;
      const w = (h && m.outcome === "home") || (!h && m.outcome === "away");
      return w ? "🟩" : m.outcome === "draw" ? "🟨" : "🟥";
    });
    const r = final.yourRow;
    const star = getFounder() ? "★ " : "";
    return `${star}38-0: ${final.tier}\n${r.won}W ${r.drawn}D ${r.lost}L · ${r.points} pts · +${prestige} prestige\n${grid.slice(0, 19).join("")}\n${grid.slice(19).join("")}\n${SITE_URL}`;
  }

  function share() {
    const text = shareText();
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  function shareOnX() {
    const text = shareText();
    if (text) openXShare(text);
  }

  function downloadCard() {
    if (!final || !run) return;
    const grid = run.matchdays
      .map((md) => {
        const m = md.yourMatch;
        const h = m.homeId === youId;
        const w = (h && m.outcome === "home") || (!h && m.outcome === "away");
        return w ? "W" : m.outcome === "draw" ? "D" : "L";
      })
      .join("");
    void shareCard({
      draft,
      clubName: getClub().name,
      c1: getClub().c1,
      tier: final.tier,
      tierLabel: TIER[final.tier].label,
      won: final.yourRow.won,
      drawn: final.yourRow.drawn,
      lost: final.yourRow.lost,
      points: final.yourRow.points,
      prestige,
      grid,
      dateLabel: todayKey(),
    });
  }

  function shareChallenge() {
    if (!run || !final) return;
    const s = teamStrengthFromDraft(draft.picks);
    const payload: ChallengePayload = {
      v: 1,
      seed: run.seed,
      budget,
      name: getClub().name,
      att: Math.round(s.att * 10) / 10,
      def: Math.round(s.def * 10) / 10,
      tier: final.tier,
      points: final.yourRow.points,
      prestige,
      n: opponentBank.length,
    };
    const url = `${location.origin}/challenge?c=${encodeChallenge(payload)}`;
    navigator.clipboard?.writeText(url).then(() => {
      setChCopied(true);
      setTimeout(() => setChCopied(false), 1800);
    });
  }

  function verify() {
    if (!run || !final) return;
    let replay = createSeasonRun(run.yourTeamId, run.yourName, opponentBank, run.seed);
    const base = teamStrengthFromDraft(draft.picks);
    for (let i = 0; i < replay.schedule.length; i++) {
      const t: Tactic = tacticLog[i] ?? "balanced";
      replay = playRound(replay, applyTactic(base, t), DEFAULT_PARAMS).run;
    }
    const f2 = finishRun(replay);
    setVerified(
      f2.tier === final.tier &&
        f2.yourRow.won === final.yourRow.won &&
        f2.yourRow.drawn === final.yourRow.drawn &&
        f2.yourRow.lost === final.yourRow.lost
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      {/* HERO */}
      {live ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="chip-skew bg-grass text-pitch-900">
              <span>MD {live.round}/38</span>
            </span>
            <span className="chip-skew bg-rust/90 text-chalk">
              <span className="animate-pulse">● Live</span>
            </span>
            <span className="chip-skew bg-pitch-700 text-chalk-dim">
              <span>{TACTIC_INFO[tactic].label}</span>
            </span>
          </div>
          <LiveMatch
            round={live.round}
            oppName={live.oppName}
            youSide={live.youSide}
            events={live.events}
            clock={clock}
            intro={intro}
            youName={run.yourName}
          />
          {(() => {
            const ev = live.others.filter((o) => o.minute <= clock).pop();
            return ev ? (
              <div key={ev.text} className="reveal truncate rounded-lg border border-pitch-600/50 bg-pitch-850 px-3 py-1.5 text-xs text-chalk-dim">
                <span className="font-semibold text-grass">⚽ Around the grounds</span> · {ev.text}
              </div>
            ) : null;
          })()}
        </div>
      ) : done && final ? (
        <div className="reveal relative overflow-hidden rounded-2xl border border-pitch-600/70 bg-pitch-850 p-7 text-center">
          <div className="text-[11px] uppercase tracking-[0.3em] text-chalk-dim">Full season</div>
          <div className="relative">
            {final.tier !== "NONE" && <div aria-hidden className={`bloom opacity-30 ${tier.cls}`} />}
            <div className={`title-card relative mt-2 font-poster text-7xl uppercase leading-none tracking-wide ${tier.cls}`}>
              {tier.label}
            </div>
          </div>
          <div className="mt-2 text-sm text-chalk-dim">{tier.sub}</div>
          <div className="mt-4 font-display text-lg tnum">
            <span className="text-grass">{final.yourRow.won}</span>
            <span className="text-pitch-600"> · </span>
            <span className="text-amber">{final.yourRow.drawn}</span>
            <span className="text-pitch-600"> · </span>
            <span className="text-rust">{final.yourRow.lost}</span>
            <span className="ml-3 text-chalk-dim">{final.yourRow.points} pts</span>
          </div>
          <div className="mt-4 border-t border-pitch-700/60 pt-4">
            <div className="font-display text-3xl font-bold tnum text-gold">+{prestigeShown.toLocaleString()}</div>
            <div className="text-[11px] uppercase tracking-wider text-chalk-dim">
              prestige · squad strength {squadStrength}
              {squadStrength < 68 ? " · underdog bonus" : ""}
            </div>
            {mode === "free" && lastRun && (() => {
              const bestOther = Math.max(
                0,
                ...getRuns().filter((r) => r.mode === "free" && r.id !== lastRun.id).map((r) => r.prestige)
              );
              return prestige > bestOther ? (
                <div className="pop mt-2 text-xs font-semibold text-gold">★ New personal best</div>
              ) : (
                <div className="mt-2 text-[11px] text-chalk-dim/70">
                  Personal best: +{bestOther.toLocaleString()} · saved to your record
                </div>
              );
            })()}
          </div>
          {lastRun?.boots && lastRun.boots.length > 0 && (
            <div className="mt-4 border-t border-pitch-700/60 pt-3">
              <div className="text-[11px] uppercase tracking-wider text-chalk-dim">Golden Boot</div>
              <div className="mt-1.5 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
                {lastRun.boots.slice(0, 3).map(([name, goals], i) => (
                  <span key={name} className={i === 0 ? "font-semibold text-gold" : "text-chalk-dim"}>
                    ⚽ {name} <span className="font-display tnum">{goals}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
          {lastNewStickers > 0 && (
            <p className="mt-3 text-xs text-chalk-dim">
              <Link href="/album" className="text-grass underline-offset-2 hover:underline">
                +{lastNewStickers} new sticker{lastNewStickers === 1 ? "" : "s"} in your album →
              </Link>
            </p>
          )}
          {(final.tier === "PERFECT" || final.tier === "INVINCIBLE") && process.env.NEXT_PUBLIC_TIP_URL && (
            <p className="mt-3 text-xs text-chalk-dim/70">
              Enjoyed this? 38-0 is one person and no ads.{" "}
              <a href={process.env.NEXT_PUBLIC_TIP_URL} className="text-gold underline-offset-2 hover:underline">
                Buy me a coffee ☕
              </a>
            </p>
          )}
          <div className="mt-4 border-t border-pitch-700/60 pt-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[10px] text-chalk-dim/70">seed: {run.seed}</span>
              <button
                onClick={verify}
                className="shrink-0 rounded-full border border-pitch-600 px-3 py-1 text-[11px] text-chalk-dim transition-colors hover:text-chalk"
              >
                {verified === null ? "Verify fairness" : verified ? "✓ Reproduced" : "✗ Mismatch"}
              </button>
            </div>
            {verified !== null && (
              <p className="mt-1.5 text-[10px] leading-relaxed text-chalk-dim/60">
                {verified
                  ? "Re-ran all 38 rounds from this seed with your tactic log and got the identical result."
                  : "Result did not reproduce (the database may have changed)."}
                {mode === "daily" && " The daily seed is public, so anyone can reproduce it."}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-pitch-600/70 bg-pitch-850 p-6">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm tnum text-chalk-dim">
              Matchday {shown}
              <span className="text-pitch-600">/{total}</span>
            </span>
            <StatusPill perfectAlive={perfectAlive} unbeaten={!!yourRow && yourRow.lost === 0} started={shown > 0} />
          </div>
          {yourRow ? (
            <div className="mt-3 font-display text-sm tnum text-chalk-dim">
              <span className="text-grass">{yourRow.won}</span>W <span className="text-amber">{yourRow.drawn}</span>D{" "}
              <span className="text-rust">{yourRow.lost}</span>L · {yourRow.points} pts · {pos}
              {pos === 1 ? "st" : pos === 2 ? "nd" : pos === 3 ? "rd" : "th"}
            </div>
          ) : (
            <p className="mt-3 text-sm text-chalk-dim">
              Your eleven against nineteen of history&apos;s best. Set a mentality, then kick off.
            </p>
          )}

          {/* MANAGER: mentality for the next match */}
          <div className="mt-4 border-t border-pitch-700/60 pt-3">
            <div className="mb-1.5 text-[11px] uppercase tracking-wider text-chalk-dim">Mentality (next match)</div>
            <div className="flex gap-1.5">
              {(Object.keys(TACTIC_INFO) as Tactic[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTactic(t)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    tactic === t ? "bg-grass text-pitch-900" : "bg-pitch-700 text-chalk-dim hover:text-chalk"
                  }`}
                  title={TACTIC_INFO[t].blurb}
                >
                  {TACTIC_INFO[t].label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CHALLENGE COMPARISON */}
      {done && mode === "challenge" && challengeGhost && final && (
        <div className="reveal rounded-2xl border border-gold/30 bg-pitch-850 p-5">
          <div className="text-center text-[11px] uppercase tracking-[0.3em] text-gold">Challenge verdict</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[
              { label: getClub().name, p: prestige, tier: final.tier, mine: true },
              { label: challengeGhost.name, p: challengeGhost.prestige, tier: challengeGhost.tier, mine: false },
            ].map((side) => {
              const winner =
                prestige === challengeGhost.prestige ? null : prestige > challengeGhost.prestige ? side.mine : !side.mine;
              return (
                <div
                  key={side.label}
                  className={`rounded-xl border p-4 text-center ${winner ? "border-gold/60 bg-gold/5" : "border-pitch-600/60"}`}
                >
                  <div className="truncate text-xs text-chalk-dim">{side.label}</div>
                  <div className={`font-display text-2xl font-bold tnum ${winner ? "text-gold" : "text-chalk"}`}>
                    +{side.p.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-chalk-dim">{side.tier}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 text-center font-display text-lg font-bold">
            {prestige === challengeGhost.prestige
              ? "Dead heat"
              : prestige > challengeGhost.prestige
              ? "You win the challenge ★"
              : "Challenge lost"}
          </div>
          {h2h && (
            <p className="mt-1.5 text-center text-xs text-chalk-dim">
              Bonus friendly, your XI vs theirs: <span className="font-display tnum text-chalk">{h2h.homeGoals}–{h2h.awayGoals}</span>
            </p>
          )}
          {challengeGhost.n !== opponentBank.length && (
            <p className="mt-1.5 text-center text-[10px] text-amber/80">
              The database changed since this challenge was created, so opponents may differ slightly.
            </p>
          )}
        </div>
      )}

      {/* CONTROLS */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {live ? (
          <button
            onClick={() => {
              setIntro(false);
              setClock(90);
            }}
            className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk hover:border-grass/50"
          >
            Skip to full time
          </button>
        ) : !done ? (
          <>
            <button
              onClick={kickNext}
              className="rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900 transition-transform duration-200 hover:scale-[1.03]"
            >
              {shown === 0 ? "Kick off →" : "Next match →"}
            </button>
            <button
              onClick={() => setAutoplay((a) => !a)}
              className="rounded-full border border-pitch-600 bg-pitch-700 px-4 py-2.5 text-sm text-chalk-dim hover:text-chalk"
            >
              {autoplay ? "⏸ Pause" : "▶ Auto-play"}
            </button>
            <div className="flex overflow-hidden rounded-full border border-pitch-600">
              {[1, 2, 4].map((s) => (
                <button
                  key={s}
                  onClick={() => changeSpeed(s)}
                  className={`px-3 py-2.5 text-xs font-semibold tnum transition-colors ${
                    speed === s ? "bg-grass text-pitch-900" : "bg-pitch-700 text-chalk-dim hover:text-chalk"
                  }`}
                >
                  ×{s}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setLive(null);
                setAutoplay(false);
                playRemaining();
                setShown(total);
              }}
              className="rounded-full border border-pitch-600 bg-pitch-700 px-4 py-2.5 text-sm text-chalk-dim hover:text-chalk"
            >
              Skip to result
            </button>
          </>
        ) : (
          <>
            <button
              onClick={share}
              className="rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900 transition-transform duration-200 hover:scale-[1.03]"
            >
              {copied ? "Copied ✓" : "Share result"}
            </button>
            <button
              onClick={shareOnX}
              title="Post your result on X"
              className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm font-semibold text-chalk transition-transform duration-200 hover:scale-[1.03]"
            >
              𝕏 Post
            </button>
            <button
              onClick={downloadCard}
              title="Your XI and season as an image, ready for the group chat"
              className="rounded-full border border-grass/50 bg-pitch-700 px-5 py-2.5 text-sm font-semibold text-chalk transition-transform duration-200 hover:scale-[1.03]"
            >
              🖼 Share card
            </button>
            {(mode === "free" || mode === "challenge") && (
              <button
                onClick={shareChallenge}
                className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-pitch-900 transition-transform duration-200 hover:scale-[1.03]"
              >
                {chCopied ? "Link copied ✓" : "⚔ Challenge a friend"}
              </button>
            )}
            {mode === "daily" ? (
              <Link href="/history" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk hover:border-grass/50">
                Your stats →
              </Link>
            ) : mode === "duel" && duel?.turn === 1 ? (
              <button onClick={nextDuelTurn} className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-pitch-900">
                Hand over → Player 2
              </button>
            ) : mode === "career" ? (
              <Link
                href="/career"
                onClick={reset} // close this season's session; career itself lives in storage
                className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-pitch-900"
              >
                Career →
              </Link>
            ) : (
              <button onClick={reset} className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk hover:border-grass/50">
                New draft
              </button>
            )}
          </>
        )}
      </div>

      {/* TRACKER */}
      <div className="rounded-2xl border border-pitch-600/60 bg-pitch-850 p-4">
        <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-chalk-dim">
          <span>38-game tracker</span>
          <span className="flex items-center gap-2">
            <Legend tone="bg-grass" label="W" />
            <Legend tone="bg-amber" label="D" />
            <Legend tone="bg-rust" label="L" />
          </span>
        </div>
        <Tracker38 cells={cells} />
      </div>

      {/* LIVE TABLE */}
      {snap && <LeagueTable standings={snap.standings} youId={youId} />}
    </div>
  );
}

function StatusPill({ perfectAlive, unbeaten, started }: { perfectAlive: boolean; unbeaten: boolean; started: boolean }) {
  if (!started) return <span className="text-xs uppercase tracking-wider text-chalk-dim">Ready</span>;
  if (perfectAlive)
    return (
      <span className="rounded-full bg-gold/15 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-gold">
        ◆ Perfect alive
      </span>
    );
  if (unbeaten)
    return (
      <span className="rounded-full bg-chalk/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-chalk">
        Unbeaten
      </span>
    );
  return (
    <span className="rounded-full bg-rust/15 px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-rust">
      Perfect gone
    </span>
  );
}

function Legend({ tone, label }: { tone: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`inline-block h-2.5 w-2.5 rounded-[2px] ${tone}`} />
      <span className="text-chalk-dim">{label}</span>
    </span>
  );
}
