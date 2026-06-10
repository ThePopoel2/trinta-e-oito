"use client";
import { useEffect } from "react";
import { useDraftStore } from "@/state/draftStore";
import { GameFlow } from "@/components/GameFlow";

export default function GauntletPage() {
  useEffect(() => {
    const s = useDraftStore.getState();
    if (s.mode !== "gauntlet") s.startGauntlet();
  }, []);

  return (
    <div>
      <div className="mx-auto max-w-2xl px-5 pt-6">
        <div className="rounded-xl border border-rust/30 bg-rust/5 px-4 py-3 text-center">
          <span className="text-[11px] uppercase tracking-[0.3em] text-rust">Gauntlet</span>
          <p className="mt-1 text-sm text-chalk-dim">
            Draft an XI, then face history&apos;s best back to back. Win or it&apos;s over.
          </p>
        </div>
      </div>
      <GameFlow />
    </div>
  );
}
