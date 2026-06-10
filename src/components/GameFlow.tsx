"use client";
import { useDraftStore } from "@/state/draftStore";
import { DraftView } from "./DraftView";
import { SeasonView } from "./SeasonView";
import { GauntletView } from "./GauntletView";
import { CupView } from "./CupView";

/** Draft until a season (or gauntlet/cup) starts, then the matching playback. Shared by all modes. */
export function GameFlow() {
  const run = useDraftStore((s) => s.run);
  const gauntlet = useDraftStore((s) => s.gauntlet);
  const cup = useDraftStore((s) => s.cup);
  if (gauntlet) return <GauntletView />;
  if (cup) return <CupView />;
  return run ? <SeasonView /> : <DraftView />;
}
