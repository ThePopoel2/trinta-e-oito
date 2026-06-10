"use client";
import { useState } from "react";
import { useDraftStore } from "@/state/draftStore";
import { getCareer, EMPTY_CAREER } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { GameFlow } from "@/components/GameFlow";

export default function CareerPage() {
  const mode = useDraftStore((s) => s.mode);
  const run = useDraftStore((s) => s.run);
  const draftPicks = useDraftStore((s) => s.draft.picks.length);
  const resultSaved = useDraftStore((s) => s.resultSaved);
  const { startCareerDraft, continueCareer } = useDraftStore();
  const [tick, setTick] = useState(0);
  const career = useClientValue(getCareer, EMPTY_CAREER, [resultSaved, tick]);

  const inCareerSession = mode === "career" && (run !== null || draftPicks > 0);

  return (
    <div>
      <div className="mx-auto max-w-2xl px-5 pt-6">
        <div className="rounded-xl border border-grass/25 bg-grass/5 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] uppercase tracking-[0.3em] text-grass">Career</span>
              <p className="mt-0.5 text-sm text-chalk-dim">
                Win the title (or stay unbeaten) to survive. Each new season, three players move on.
                Season N prestige counts N times.
              </p>
            </div>
            <div className="font-display tnum text-right">
              {career.active ? (
                <>
                  <div className="text-2xl font-bold text-grass">S{career.seasons + 1}</div>
                  <div className="text-[10px] uppercase tracking-wider text-chalk-dim">
                    {career.prestige.toLocaleString()} prestige
                  </div>
                </>
              ) : career.bestSeasons > 0 ? (
                <>
                  <div className="text-2xl font-bold text-gold">{career.bestSeasons}</div>
                  <div className="text-[10px] uppercase tracking-wider text-chalk-dim">best career (seasons)</div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {inCareerSession ? (
        <GameFlow />
      ) : (
        <div className="mx-auto max-w-md px-5 py-12 text-center">
          {career.active ? (
            <>
              <h2 className="font-display text-2xl font-bold">
                Season {career.seasons} survived
              </h2>
              <p className="mt-2 text-sm text-chalk-dim">
                Career prestige: <span className="font-display tnum text-gold">{career.prestige.toLocaleString()}</span>.
                Three of your players have moved on — refill the gaps and go again.
              </p>
              <button
                onClick={() => {
                  continueCareer();
                  setTick((t) => t + 1);
                }}
                className="mt-6 rounded-full bg-grass px-7 py-3 font-semibold text-pitch-900 transition-transform hover:scale-[1.03]"
              >
                Start season {career.seasons + 1} →
              </button>
            </>
          ) : (
            <>
              <h2 className="font-display text-2xl font-bold">
                {career.bestSeasons > 0 ? "Career over" : "Start a career"}
              </h2>
              <p className="mt-2 text-sm text-chalk-dim">
                {career.bestSeasons > 0
                  ? `Your best run: ${career.bestSeasons} season${career.bestSeasons === 1 ? "" : "s"}, ${career.bestPrestige.toLocaleString()} prestige. Draft a new XI and try to beat it.`
                  : "Draft an XI and keep winning titles, season after season, while your squad churns beneath you."}
              </p>
              <button
                onClick={() => {
                  startCareerDraft();
                  setTick((t) => t + 1);
                }}
                className="mt-6 rounded-full bg-grass px-7 py-3 font-semibold text-pitch-900 transition-transform hover:scale-[1.03]"
              >
                New career →
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
