"use client";
import { useDraftStore } from "@/state/draftStore";
import { DraftView } from "./DraftView";
import { SeasonView } from "./SeasonView";

/** Renders the draft until a season is started, then the season playback. Shared by all modes. */
export function GameFlow() {
  const run = useDraftStore((s) => s.run);
  return run ? <SeasonView /> : <DraftView />;
}
