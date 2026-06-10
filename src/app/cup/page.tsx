"use client";
import { useEffect } from "react";
import { useDraftStore } from "@/state/draftStore";
import { GameFlow } from "@/components/GameFlow";

export default function CupPage() {
  useEffect(() => {
    const s = useDraftStore.getState();
    if (s.mode !== "cup") s.startCup();
  }, []);

  return (
    <div>
      <div className="mx-auto max-w-2xl px-5 pt-6">
        <div className="rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-center">
          <span className="text-[11px] uppercase tracking-[0.3em] text-gold">Continental Cup</span>
          <p className="mt-1 text-sm text-chalk-dim">
            A group of four, then two-legged knockouts against the giants. Aggregate rules. Penalties if it stays level.
          </p>
        </div>
      </div>
      <GameFlow />
    </div>
  );
}
