"use client";
import { Suspense, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { decodeChallenge } from "@/lib/challenge";
import { useDraftStore } from "@/state/draftStore";
import { GameFlow } from "@/components/GameFlow";

function ChallengeInner() {
  const params = useSearchParams();
  const payload = useMemo(() => decodeChallenge(params.get("c") ?? ""), [params]);
  const mode = useDraftStore((s) => s.mode);
  const ghost = useDraftStore((s) => s.challengeGhost);

  useEffect(() => {
    if (!payload) return;
    const s = useDraftStore.getState();
    if (s.mode !== "challenge" || s.chSeed !== payload.seed) s.startChallenge(payload);
  }, [payload]);

  if (!payload) {
    return (
      <div className="mx-auto max-w-md px-5 py-14 text-center">
        <h1 className="font-display text-2xl font-bold">Broken challenge link</h1>
        <p className="mt-2 text-sm text-chalk-dim">This link is missing or corrupted. Ask your friend to share it again.</p>
        <Link href="/draft" className="mt-6 inline-block rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900">
          Free play instead
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-2xl px-5 pt-6">
        <div className="rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-center">
          <span className="text-[11px] uppercase tracking-[0.3em] text-gold">⚔ Challenge</span>
          <p className="mt-1 text-sm text-chalk-dim">
            <span className="font-semibold text-chalk">{payload.name}</span> scored{" "}
            <span className="font-display tnum text-gold">+{payload.prestige.toLocaleString()}</span> ({payload.tier},{" "}
            {payload.points} pts){payload.budget ? ` under a ${payload.budget} budget` : ""}. Same dice, same opponents.
            Beat it.
          </p>
        </div>
      </div>
      {mode === "challenge" && ghost ? <GameFlow /> : null}
    </div>
  );
}

export default function ChallengePage() {
  return (
    <Suspense fallback={null}>
      <ChallengeInner />
    </Suspense>
  );
}
