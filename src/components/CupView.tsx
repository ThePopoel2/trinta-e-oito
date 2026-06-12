"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { sortStandings } from "@/engine";
import { useDraftStore, CupMatch } from "@/state/draftStore";
import { getClub, DEFAULT_CLUB } from "@/state/storage";
import { openXShare } from "@/lib/shareX";
import { SITE_URL } from "@/lib/site";
import { useClientValue } from "@/state/useClientValue";
import { playFanfare } from "@/lib/sound";
import { LiveMatch } from "./LiveMatch";
import { LeagueTable } from "./LeagueTable";

const STAGE_LABEL: Record<string, string> = { group: "Group stage", qf: "Quarter-final", sf: "Semi-final", final: "The Final" };

export function CupView() {
  const { cup, cupNext, cupResolve, startCup, lastRun, lastNewStickers } = useDraftStore();
  const club = useClientValue(getClub, DEFAULT_CLUB);
  const [live, setLive] = useState<CupMatch | null>(null);
  const [intro, setIntro] = useState(false);
  const [clock, setClock] = useState(0);

  useEffect(() => {
    if (!intro) return;
    const t = setTimeout(() => setIntro(false), 1100);
    return () => clearTimeout(t);
  }, [intro]);

  useEffect(() => {
    if (!live || intro || clock >= 90) return;
    const t = setTimeout(() => setClock((c) => Math.min(90, c + 1)), 36);
    return () => clearTimeout(t);
  }, [live, intro, clock]);

  useEffect(() => {
    if (!live || clock < 90) return;
    const t = setTimeout(() => {
      cupResolve();
      setLive(null);
    }, 500);
    return () => clearTimeout(t);
  }, [live, clock, cupResolve]);

  const won = cup?.won ?? false;
  useEffect(() => {
    if (won) playFanfare();
  }, [won]);

  if (!cup) return null;

  function kickoff() {
    const m = cupNext();
    if (!m) return;
    setLive(m);
    setIntro(true);
    setClock(0);
  }

  const youHome = live ? live.match.homeId === "you" : true;
  const table = sortStandings(Object.values(cup.rows));

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      {/* stage ribbon */}
      <div className="flex items-center justify-between rounded-xl border border-pitch-600/60 bg-pitch-850 px-4 py-3">
        <span className="chip-skew bg-gold text-pitch-900">
          <span>{STAGE_LABEL[cup.stage]}</span>
        </span>
        <span className="font-display text-sm tnum text-gold">+{cup.banked.toLocaleString()} banked</span>
      </div>

      {live ? (
        <LiveMatch
          round={cup.results.length + 1}
          oppName={live.oppName}
          youSide={youHome ? "home" : "away"}
          events={live.events}
          clock={clock}
          intro={intro}
          youName={club.name}
        />
      ) : cup.over ? (
        <div className="reveal relative overflow-hidden rounded-2xl border border-pitch-600/70 bg-pitch-850 p-7 text-center">
          {cup.won && <div aria-hidden className="bloom text-gold opacity-30" />}
          <div className="text-[11px] uppercase tracking-[0.3em] text-chalk-dim">
            {cup.won ? "Continental champions" : `Knocked out in ${cup.outAt}`}
          </div>
          <div className={`title-card relative mt-2 font-poster text-6xl uppercase leading-none tracking-wide ${cup.won ? "text-gold" : "text-chalk"}`}>
            {cup.won ? "🏆 Winners" : "Out"}
          </div>
          {cup.pens && (
            <p className="mt-2 text-sm text-chalk-dim">
              Penalties: <span className="font-display tnum text-chalk">{cup.pens.you}–{cup.pens.opp}</span>
            </p>
          )}
          <div className="mt-3 font-display text-2xl font-bold tnum text-gold">
            +{(lastRun?.prestige ?? 0).toLocaleString()} prestige
          </div>
          {lastNewStickers > 0 && (
            <p className="mt-3 text-xs text-chalk-dim">
              <Link href="/album" className="text-grass underline-offset-2 hover:underline">
                +{lastNewStickers} new sticker{lastNewStickers === 1 ? "" : "s"} in your album →
              </Link>
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-pitch-600/70 bg-pitch-850 p-6 text-center">
          {cup.stage === "group" ? (
            <p className="text-sm text-chalk-dim">
              Matchday {cup.groupRound + 1} of 6. Finish top two of the group to reach the knockouts.
            </p>
          ) : (
            <p className="text-sm text-chalk-dim">
              {cup.legs.length === 0
                ? `Two legs against ${cup.draw[cup.stage].name}. Away first.`
                : `Second leg, at home. Aggregate carries.`}
              {cup.stage === "final" && " One match. Winner takes the cup."}
            </p>
          )}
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
        ) : cup.over ? (
          <>
            <button onClick={startCup} className="rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900">
              New campaign
            </button>
            <button
              onClick={() =>
                openXShare(
                  cup.won
                    ? `🏆 CONTINENTAL CHAMPIONS in 38-0 · +${(lastRun?.prestige ?? 0).toLocaleString()} prestige\n${SITE_URL}/cup`
                    : `Cup run over: knocked out in ${cup.outAt} · +${(lastRun?.prestige ?? 0).toLocaleString()} prestige\n${SITE_URL}/cup`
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
            {cup.stage === "group"
              ? `Group MD ${cup.groupRound + 1} →`
              : cup.stage === "final"
              ? "Play the final →"
              : `${cup.stage.toUpperCase()} leg ${cup.legs.length + 1} →`}
          </button>
        )}
      </div>

      {/* group table */}
      {cup.stage === "group" && !cup.over && <LeagueTable standings={table} youId="you" />}
    </div>
  );
}
