"use client";
import { useDraftStore } from "@/state/draftStore";
import { GameFlow } from "@/components/GameFlow";

export default function DuelPage() {
  const mode = useDraftStore((s) => s.mode);
  const duel = useDraftStore((s) => s.duel);
  const { startDuel, reset } = useDraftStore();

  const bothDone = duel?.p1 && duel?.p2;

  if (mode !== "duel" || !duel) {
    return (
      <div className="mx-auto max-w-md px-5 py-14 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-grass">Head-to-head</p>
        <h1 className="mt-3 font-display text-3xl font-bold">Duel</h1>
        <p className="mt-3 text-sm text-chalk-dim">
          Two managers, one device. Both get the <span className="text-chalk">exact same dice rolls</span> and the
          same 19 opponents. Draft better, manage better, score more prestige.
        </p>
        <button
          onClick={startDuel}
          className="mt-7 rounded-full bg-grass px-7 py-3 font-semibold text-pitch-900 transition-transform hover:scale-[1.03]"
        >
          Start a duel →
        </button>
      </div>
    );
  }

  if (bothDone) {
    const p1 = duel.p1!;
    const p2 = duel.p2!;
    const winner = p1.prestige === p2.prestige ? 0 : p1.prestige > p2.prestige ? 1 : 2;
    return (
      <div className="mx-auto max-w-md px-5 py-14 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-grass">Duel result</p>
        <h1 className="mt-3 font-poster text-5xl uppercase leading-none tracking-wide">
          {winner === 0 ? "Dead heat" : `Player ${winner} wins`}
        </h1>
        <div className="mt-7 grid grid-cols-2 gap-3">
          {[
            ["Player 1", p1, winner === 1],
            ["Player 2", p2, winner === 2],
          ].map(([label, r, won]) => {
            const res = r as { tier: string; points: number; prestige: number };
            return (
              <div
                key={label as string}
                className={`rounded-2xl border p-5 ${won ? "border-gold/50 bg-gold/5" : "border-pitch-600/60 bg-pitch-850"}`}
              >
                <div className="text-[11px] uppercase tracking-wider text-chalk-dim">{label as string}</div>
                <div className={`mt-1 font-display text-2xl font-bold tnum ${won ? "text-gold" : "text-chalk"}`}>
                  +{res.prestige.toLocaleString()}
                </div>
                <div className="mt-1 text-xs text-chalk-dim">
                  {res.tier} · {res.points} pts
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-7 flex justify-center gap-2">
          <button onClick={startDuel} className="rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900">
            Rematch
          </button>
          <button onClick={reset} className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-2xl px-5 pt-6">
        <div className="rounded-xl border border-grass/25 bg-grass/5 px-4 py-3 text-center">
          <span className="text-[11px] uppercase tracking-[0.3em] text-grass">
            Duel · Player {duel.turn} {duel.turn === 2 && duel.p1 ? `· target +${duel.p1.prestige.toLocaleString()}` : ""}
          </span>
          <p className="mt-1 text-sm text-chalk-dim">
            {duel.turn === 1 ? "Player 1 drafts and plays first. No peeking, Player 2." : "Same rolls, same opponents. Beat the score."}
          </p>
        </div>
      </div>
      <GameFlow />
    </div>
  );
}
