"use client";
import { useDraftStore } from "@/state/draftStore";
import { eligiblePlayers, isComplete, openSlots } from "@/engine";
import { FormationBoard } from "@/components/FormationBoard";
import { PlayerChip } from "@/components/PlayerChip";
import { LeagueTable } from "@/components/LeagueTable";
import { ResultCard } from "@/components/ResultCard";

export default function DraftPage() {
  const { draft, current, result, roll, pick, reroll, simulate, reset } = useDraftStore();
  const complete = isComplete(draft);

  if (result) {
    return (
      <main className="mx-auto max-w-2xl space-y-6 p-6">
        <ResultCard result={result} />
        <LeagueTable standings={result.standings} youId={result.yourTeamId} />
        <button
          onClick={reset}
          className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-black"
        >
          New draft
        </button>
      </main>
    );
  }

  const eligible = current ? eligiblePlayers(current, draft) : [];
  const open = openSlots(draft);

  return (
    <main className="mx-auto grid max-w-4xl gap-6 p-6 md:grid-cols-2">
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#F4F6F5]">Your XI ({draft.picks.length}/11)</h2>
        <FormationBoard draft={draft} />
        {complete ? (
          <button
            onClick={simulate}
            className="w-full rounded-lg bg-[#E8B931] px-4 py-3 font-extrabold text-black"
          >
            Simulate 38-game season
          </button>
        ) : (
          <p className="text-sm text-emerald-200/60">Fill all 11 slots to simulate.</p>
        )}
      </section>

      <section className="space-y-3">
        {!current ? (
          <button
            onClick={roll}
            disabled={complete}
            className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-bold text-black disabled:opacity-40"
          >
            🎲 Roll dice
          </button>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg bg-[#13352a] p-3">
              <div className="text-sm text-emerald-300/70">You rolled</div>
              <div className="text-lg font-bold text-[#F4F6F5]">
                {current.clubName} {current.seasonLabel}
              </div>
            </div>
            <div className="text-xs uppercase tracking-wide text-emerald-400/60">
              Pick one (fills first matching open slot)
            </div>
            <div className="grid gap-2">
              {eligible.length === 0 && (
                <p className="text-sm text-[#E5484D]">
                  No eligible players for open slots — reroll.
                </p>
              )}
              {eligible.map((p) => {
                const slot = open.find((s) => s.category === p.position);
                return slot ? (
                  <PlayerChip key={p.id} player={p} onClick={() => pick(p, slot.id)} />
                ) : null;
              })}
            </div>
            <button
              onClick={reroll}
              disabled={draft.rerollsRemaining <= 0}
              className="rounded-lg bg-black/30 px-3 py-2 text-sm text-emerald-200 ring-1 ring-emerald-900/50 disabled:opacity-40"
            >
              Reroll ({draft.rerollsRemaining} left)
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
