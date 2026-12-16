"use client";
import { useEffect, useState } from "react";
import { eligiblePlayers, isComplete, openSlots, canAfford, remainingBudget, linesOf, isNaturalFit, BUDGET_DEFAULT, Position, FormationSlot } from "@/engine";
import { fold } from "@/lib/fold";
import { useDraftStore, filterPool, pickablePlayers } from "@/state/draftStore";
import { FormationPicker } from "./FormationPicker";
import { getFounder } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { playRoll } from "@/lib/sound";
import { PitchBoard } from "./PitchBoard";
import { Meters } from "./Meters";
import { PlayerChip } from "./PlayerChip";

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-pitch-600 px-2.5 py-1 text-chalk-dim">
      {children}
    </span>
  );
}

function NeedsHint({ open }: { open: { category: Position }[] }) {
  const order: Position[] = ["GK", "DEF", "MID", "FWD"];
  const counts = order
    .map((c) => ({ c, n: open.filter((s) => s.category === c).length }))
    .filter((x) => x.n > 0);
  if (counts.length === 0) return null;
  return (
    <p className="text-center text-xs text-chalk-dim">
      Still needed:{" "}
      {counts.map((x, i) => (
        <span key={x.c}>
          {i > 0 && <span className="text-pitch-600"> · </span>}
          <span className="text-chalk">{x.n}</span> {x.c}
        </span>
      ))}
    </p>
  );
}

export function DraftView() {
  const { formationName, draft, current, teamCount, dataLoaded, mode, budget, weeklyRule, formationConfirmed, poolFilter, initData, setBudget, setPoolFilter, confirmFormation, roll, pick, undoPick, reroll, simulate } =
    useDraftStore();
  const founder = useClientValue(() => Boolean(getFounder()), false);
  const budgetLeft = budget !== null ? remainingBudget(budget, draft.picks) : null;
  useEffect(() => {
    initData();
  }, [initData]);
  const [rolling, setRolling] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const complete = isComplete(draft);

  // first-visit primer, shown once ever
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (!localStorage.getItem("t38.intro")) setShowIntro(true);
      } catch {
        /* private mode */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);
  function dismissIntro() {
    setShowIntro(false);
    try {
      localStorage.setItem("t38.intro", "1");
    } catch {
      /* ignore */
    }
  }
  // Seed-shared modes must draw from the full pool to be fair for everyone.
  const dailyLoading = (mode === "daily" || mode === "challenge" || mode === "duel") && !dataLoaded;

  function doRoll() {
    if (rolling || dailyLoading) return;
    playRoll();
    setRolling(true);
    setTimeout(() => {
      roll();
      setRolling(false);
    }, 620);
  }
  const open = openSlots(draft);
  const eligible = current ? eligiblePlayers(current, draft) : [];
  const stuck = current !== null && pickablePlayers({ draft, budget, weeklyRule }, current).length === 0;
  const filled = draft.picks.length;
  const picking = formationConfirmed || draft.picks.length > 0;

  // desktop flow: R rolls, 1-9 signs the nth listed player at his best slot
  useEffect(() => {
    if (!picking) return;
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.key === "r" || e.key === "R") && !current && !complete) {
        e.preventDefault();
        doRoll();
      } else if (current && /^[1-9]$/.test(e.key)) {
        const p = eligible[Number(e.key) - 1];
        if (!p) return;
        const lines = new Set(linesOf(p));
        const slots = open.filter((s) => lines.has(s.category));
        const best = slots.find((s) => isNaturalFit(s.role, p)) ?? slots[0];
        if (best) {
          e.preventDefault();
          pick(p, best.id);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picking, current, complete, eligible, open]);

  // Step 1: choose your shape before anything else
  if (!picking) return <FormationPicker />;

  return (
    <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
        <section className="space-y-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-poster text-3xl uppercase leading-none sm:text-4xl">Your XI</h2>
            <span className="flex items-baseline gap-3">
              {founder && mode === "free" && filled > 0 && (
                <button
                  onClick={undoPick}
                  className="text-xs text-chalk-dim transition-colors hover:text-chalk"
                  title="Founders Pass: remove your last pick (free play only)"
                >
                  ↩ Undo
                </button>
              )}
              <span className="font-poster text-3xl leading-none tnum text-grass">
                {filled}
                <span className="text-chalk-dim/50">/11</span>
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-display font-semibold tnum text-chalk">{formationName}</span>
            {filled === 0 && (
              <button onClick={() => confirmFormation(false)} className="text-xs text-chalk-dim hover:text-chalk">
                change formation
              </button>
            )}
          </div>

          {mode === "free" && poolFilter && (
            <div className="flex items-center justify-between rounded-xl border border-grass/40 bg-grass/5 px-3 py-2">
              <span className="text-xs text-chalk">
                <span className="font-semibold text-grass">Themed draft:</span> {poolFilter.label} only
              </span>
              {filled === 0 && (
                <button onClick={() => setPoolFilter(null)} className="text-[11px] text-chalk-dim hover:text-chalk">
                  clear
                </button>
              )}
            </div>
          )}

          {mode === "free" && filled === 0 && (
            <div>
              <div className="mb-2 text-[11px] uppercase tracking-wider text-chalk-dim">Draft rules</div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setBudget(null)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    budget === null ? "bg-grass text-pitch-900" : "bg-pitch-700 text-chalk-dim hover:text-chalk"
                  }`}
                >
                  Classic
                </button>
                <button
                  onClick={() => setBudget(BUDGET_DEFAULT)}
                  title="Total squad OVR is capped: every star costs you depth elsewhere"
                  className={`rounded-full px-3 py-1.5 text-xs font-medium tnum transition-colors ${
                    budget !== null ? "bg-gold text-pitch-900" : "bg-pitch-700 text-chalk-dim hover:text-chalk"
                  }`}
                >
                  Budget {BUDGET_DEFAULT}
                </button>
              </div>
            </div>
          )}

          {budget !== null && budgetLeft !== null && (
            <div className="rounded-xl border border-gold/30 bg-gold/5 px-3 py-2">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] uppercase tracking-wider text-chalk-dim">Budget left</span>
                <span className="font-display text-lg font-bold tnum text-gold">{budgetLeft}</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-pitch-700">
                <div className="h-full rounded-full bg-gold/80 transition-[width] duration-300" style={{ width: `${Math.max(0, (budgetLeft / budget) * 100)}%` }} />
              </div>
            </div>
          )}

          <PitchBoard draft={draft} />
          <Meters picks={draft.picks} />
          {complete ? (
            <button
              onClick={simulate}
              className="min-h-14 w-full rounded-full bg-grass px-6 py-3.5 font-poster text-xl uppercase tracking-wide text-pitch-900 shadow-[0_0_40px_oklch(0.83_0.15_80/0.35)] transition-transform duration-300 hover:scale-[1.02]"
            >
              {mode === "gauntlet" ? "Enter the gauntlet →" : mode === "cup" ? "Start the campaign →" : "Play the season →"}
            </button>
          ) : (
            <NeedsHint open={open} />
          )}
        </section>

        <section className={`space-y-4 ${current ? "order-first lg:order-none" : ""}`}>
          {showIntro && filled === 0 && (
            <div className="reveal rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm">
              <ol className="space-y-1 text-chalk-dim">
                <li><span className="font-display font-bold text-gold">1</span> The dice lands on a real club-season from history.</li>
                <li><span className="font-display font-bold text-gold">2</span> Sign one of its players into your XI.</li>
                <li><span className="font-display font-bold text-gold">3</span> Survive 38 games. No losses. No draws. 38-0.</li>
              </ol>
              <button onClick={dismissIntro} className="mt-3 rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-pitch-900">
                Got it
              </button>
            </div>
          )}

          {!current && !complete && (
            <div className="flex flex-col items-center gap-5 rounded-2xl border border-pitch-600/70 bg-[radial-gradient(90%_80%_at_50%_0%,oklch(0.24_0.02_165),var(--color-pitch-850))] p-8 text-center">
              <p className="max-w-xs text-sm text-chalk-dim">
                Roll to land on a real club-season. Pick one player into an open slot. Repeat until
                your eleven is set.
              </p>
              <button
                onClick={doRoll}
                disabled={dailyLoading || rolling}
                className={`grid h-28 w-28 place-items-center rounded-[22px] text-pitch-900 transition-transform duration-300 hover:scale-105 active:scale-95 disabled:opacity-60 ${
                  rolling ? "dice-rolling" : ""
                } ${founder ? "bg-gold shadow-[0_0_40px_oklch(0.91_0.09_95/0.45)]" : "bg-grass shadow-[0_0_40px_oklch(0.83_0.15_80/0.45)]"}`}
                aria-label="Roll the dice"
              >
                <svg viewBox="0 0 24 24" className="h-14 w-14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                  <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
                  <circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" stroke="none" />
                  <circle cx="15.5" cy="8.5" r="1.3" fill="currentColor" stroke="none" />
                  <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
                  <circle cx="8.5" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
                  <circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
                </svg>
              </button>
              <span className="font-display text-sm tnum text-chalk-dim" aria-live="polite">
                {dailyLoading
                  ? "Loading the full database…"
                  : rolling
                  ? "Rolling…"
                  : `Roll #${draft.rollsUsed + 1} · ${(mode === "free" && poolFilter
                      ? filterPool(useDraftStore.getState().clubSeasons, poolFilter).length
                      : teamCount
                    ).toLocaleString()} club-seasons`}
              </span>
            </div>
          )}

          {complete && !current && (
            <div className="rounded-2xl border border-grass/40 bg-pitch-850 p-8 text-center">
              <div className="font-poster text-4xl uppercase leading-none text-grass">Squad complete</div>
              <p className="mt-2 text-sm text-chalk-dim">Time to chase 38-0.</p>
            </div>
          )}

          {current && (
            <div className="pop space-y-4 rounded-2xl border border-pitch-600/70 bg-pitch-850 p-4 sm:p-5">
              <div>
                <div className="wipe-in flex items-stretch">
                  <span className="flex items-center bg-grass px-3 font-poster text-sm tracking-[0.14em] text-pitch-900">
                    YOU ROLLED
                  </span>
                  <span className="min-w-0 flex-1 bg-chalk px-3 py-1.5 font-poster text-2xl uppercase leading-tight text-pitch-900 sm:text-3xl">
                    {current.clubName}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                  <Badge>{current.league}</Badge>
                  <Badge>{current.seasonLabel}</Badge>
                  {current.finalPosition > 0 && <Badge>finished #{current.finalPosition}</Badge>}
                </div>
              </div>

              <div className="text-[11px] uppercase tracking-wider text-chalk-dim">
                Pick one for an open slot
              </div>
              <div className="border-t border-pitch-600/60">
                {stuck && (
                  <div className="col-span-full space-y-2">
                    <p className="text-sm text-amber">
                      Nobody from this squad fits your open slots{draft.rerollsRemaining > 0 ? ". Reroll." : "."}
                    </p>
                    {draft.rerollsRemaining <= 0 && (
                      <button
                        onClick={roll}
                        className="rounded-full bg-grass px-4 py-1.5 text-sm font-bold text-pitch-900"
                      >
                        Roll again (free)
                      </button>
                    )}
                  </div>
                )}
                {eligible.map((p) => {
                  // every open slot in a line he really played, deduped by role; natural fits first
                  const lines = new Set(linesOf(p));
                  const byRole = new Map<string, { slot: FormationSlot; natural: boolean }>();
                  for (const s of open) {
                    if (!lines.has(s.category)) continue;
                    const natural = isNaturalFit(s.role, p);
                    const existing = byRole.get(s.role);
                    if (!existing || (natural && !existing.natural)) byRole.set(s.role, { slot: s, natural });
                  }
                  const options = [...byRole.values()].sort((a, b) => Number(b.natural) - Number(a.natural));
                  if (options.length === 0) return null;
                  const overBudget =
                    budget !== null && !canAfford(budget, draft.picks, draft.formation.slots.length, p.rating.ovr);
                  const overRule = weeklyRule?.maxOvr !== undefined && p.rating.ovr > weeklyRule.maxOvr;
                  const alreadySigned = draft.picks.some((pk) => fold(pk.player.name) === fold(p.name));
                  const affordable = !overBudget && !overRule && !alreadySigned;
                  return (
                    <div
                      key={p.id}
                      className={affordable ? "" : "pointer-events-none opacity-35"}
                      title={
                        affordable
                          ? undefined
                          : alreadySigned
                          ? "Already in your XI"
                          : overRule
                          ? `This week's rule: max OVR ${weeklyRule?.maxOvr}`
                          : "Over budget for your remaining slots"
                      }
                    >
                      <PlayerChip player={p} onClick={() => pick(p, options[0].slot.id)} />
                      {options.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5 py-2 pl-[3.5rem]">
                          {options.map(({ slot, natural }) => (
                            <button
                              key={slot.role}
                              onClick={() => pick(p, slot.id)}
                              title={natural ? "His real position" : "Playable, off his documented role"}
                              className={`min-h-8 rounded-md px-2.5 text-[11px] font-bold tracking-wide transition-colors ${
                                natural
                                  ? "bg-gold/15 text-gold ring-1 ring-gold/40 hover:bg-gold hover:text-pitch-900"
                                  : "bg-pitch-800 text-chalk-dim ring-1 ring-pitch-600/60 hover:bg-grass hover:text-pitch-900"
                              }`}
                            >
                              {slot.role}
                              {natural ? " ●" : ""}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                onClick={reroll}
                disabled={draft.rerollsRemaining <= 0}
                className="min-h-12 w-full rounded-full border border-pitch-600 px-4 py-2 text-sm font-semibold text-chalk-dim transition-colors hover:border-grass/60 hover:text-chalk disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reroll · {draft.rerollsRemaining} left
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
