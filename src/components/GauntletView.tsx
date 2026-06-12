"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useDraftStore, GauntletRound } from "@/state/draftStore";
import { getClub, DEFAULT_CLUB } from "@/state/storage";
import { openXShare } from "@/lib/shareX";
import { SITE_URL } from "@/lib/site";
import { useClientValue } from "@/state/useClientValue";
import { LiveMatch } from "./LiveMatch";

export function GauntletView() {
  const { gauntlet, gauntletNext, gauntletResolve, startGauntlet, lastRun } = useDraftStore();
  const club = useClientValue(getClub, DEFAULT_CLUB);
  const [live, setLive] = useState<GauntletRound | null>(null);
  const [intro, setIntro] = useState(false);
  const [clock, setClock] = useState(0);

  // intro card holds kickoff
  useEffect(() => {
    if (!intro) return;
    const t = setTimeout(() => setIntro(false), 1100);
    return () => clearTimeout(t);
  }, [intro]);

  // clock
  useEffect(() => {
    if (!live || intro || clock >= 90) return;
    const t = setTimeout(() => setClock((c) => Math.min(90, c + 1)), 36);
    return () => clearTimeout(t);
  }, [live, intro, clock]);

  // commit at full time
  useEffect(() => {
    if (!live || clock < 90) return;
    const t = setTimeout(() => {
      gauntletResolve();
      setLive(null);
    }, 500);
    return () => clearTimeout(t);
  }, [live, clock, gauntletResolve]);

  if (!gauntlet) return null;

  function kickoff() {
    const round = gauntletNext();
    if (!round) return;
    setLive(round);
    setIntro(true);
    setClock(0);
  }

  const nextRound = gauntlet.round + 1;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      {/* scalp ribbon */}
      <div className="flex items-center justify-between rounded-xl border border-pitch-600/60 bg-pitch-850 px-4 py-3">
        <span className="font-display text-sm tnum">
          <span className="text-grass">{gauntlet.round}</span>
          <span className="text-chalk-dim"> scalp{gauntlet.round === 1 ? "" : "s"}</span>
        </span>
        <span className="font-display text-sm tnum text-gold">+{gauntlet.banked.toLocaleString()} banked</span>
      </div>

      {live ? (
        <LiveMatch
          round={nextRound}
          oppName={live.oppName}
          youSide="home"
          events={live.events}
          clock={clock}
          intro={intro}
          youName={club.name}
        />
      ) : gauntlet.over ? (
        <div className="reveal rounded-2xl border border-pitch-600/70 bg-pitch-850 p-7 text-center">
          <div className="text-[11px] uppercase tracking-[0.3em] text-chalk-dim">
            {gauntlet.endedBy === "draw" ? "Held to a draw" : "Beaten"}
          </div>
          <div className="title-card mt-2 font-poster text-6xl uppercase leading-none tracking-wide text-chalk">
            {gauntlet.round} scalp{gauntlet.round === 1 ? "" : "s"}
          </div>
          <div className="mt-3 font-display text-2xl font-bold tnum text-gold">
            +{(lastRun?.prestige ?? gauntlet.banked).toLocaleString()} prestige
          </div>
          <p className="mt-2 text-sm text-chalk-dim">
            Only wins keep you alive. The opposition only gets stronger.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-pitch-600/70 bg-pitch-850 p-7 text-center">
          <div className="text-[11px] uppercase tracking-[0.3em] text-gold">Round {nextRound}</div>
          <p className="mx-auto mt-3 max-w-sm text-sm text-chalk-dim">
            {gauntlet.round === 0
              ? "Beat history's best, one after another. A draw or a loss ends the run. Each scalp banks more prestige than the last."
              : "The pool gets thinner and stronger every round."}
          </p>
        </div>
      )}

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
        ) : gauntlet.over ? (
          <>
            <button onClick={startGauntlet} className="rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900">
              Run it back
            </button>
            <button
              onClick={() =>
                openXShare(
                  `${gauntlet.round} scalp${gauntlet.round === 1 ? "" : "s"} in the 38-0 Gauntlet before ${
                    gauntlet.endedBy === "draw" ? "a draw ended it" : "going down"
                  } · +${(lastRun?.prestige ?? gauntlet.banked).toLocaleString()} prestige\n${SITE_URL}/gauntlet`
                )
              }
              className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm font-semibold text-chalk"
            >
              𝕏 Post
            </button>
            <Link href="/history" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">
              Your stats
            </Link>
          </>
        ) : (
          <button
            onClick={kickoff}
            className="rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900 transition-transform duration-200 hover:scale-[1.03]"
          >
            {gauntlet.round === 0 ? "First opponent →" : "Next opponent →"}
          </button>
        )}
      </div>
    </div>
  );
}
