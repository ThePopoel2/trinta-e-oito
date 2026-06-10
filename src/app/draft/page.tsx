"use client";
import { useEffect } from "react";
import { useDraftStore } from "@/state/draftStore";
import { GameFlow } from "@/components/GameFlow";

export default function DraftPage() {
  // Arriving at free play: switch away from a daily session, but keep an in-progress free draft.
  useEffect(() => {
    const s = useDraftStore.getState();
    if (s.mode === "daily") s.startFree();
  }, []);
  return <GameFlow />;
}
