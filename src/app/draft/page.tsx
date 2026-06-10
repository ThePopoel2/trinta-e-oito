"use client";
import { useEffect } from "react";
import { useDraftStore } from "@/state/draftStore";
import { GameFlow } from "@/components/GameFlow";

export default function DraftPage() {
  // Arriving at free play: close any daily/career/duel session, but keep an in-progress free draft.
  useEffect(() => {
    const s = useDraftStore.getState();
    if (s.mode !== "free") s.startFree();
  }, []);
  return <GameFlow />;
}
