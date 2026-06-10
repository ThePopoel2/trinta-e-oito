"use client";
import { useDraftStore } from "@/state/draftStore";
import { DraftView } from "./DraftView";
import { SeasonView } from "./SeasonView";
import { GauntletView } from "./GauntletView";

/** Draft until a season (or gauntlet) starts, then the matching playback. Shared by all modes. */
export function GameFlow() {
  const run = useDraftStore((s) => s.run);
  const gauntlet = useDraftStore((s) => s.gauntlet);
  if (gauntlet) return <GauntletView />;
  return run ? <SeasonView /> : <DraftView />;
}
