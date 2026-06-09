"use client";
import { useDraftStore } from "@/state/draftStore";
import { DraftView } from "@/components/DraftView";
import { SeasonView } from "@/components/SeasonView";

export default function DraftPage() {
  const season = useDraftStore((s) => s.season);
  return season ? <SeasonView /> : <DraftView />;
}
