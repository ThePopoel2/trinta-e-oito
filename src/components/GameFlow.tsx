"use client";
import { useDraftStore } from "@/state/draftStore";
import { DraftView } from "./DraftView";
import { SeasonView } from "./SeasonView";

/** Renders the draft until a season is simulated, then the season playback. Shared by /draft and /daily. */
export function GameFlow() {
  const season = useDraftStore((s) => s.season);
  return season ? <SeasonView /> : <DraftView />;
}
