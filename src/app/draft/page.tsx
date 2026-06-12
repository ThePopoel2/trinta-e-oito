"use client";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useDraftStore, filterPool } from "@/state/draftStore";
import { GameFlow } from "@/components/GameFlow";

/** Themed deep links from the record pages: /draft?season=2003-04 locks the
 * dice to one season; /draft?club=arsenal to one club's whole history. */
function DraftInner() {
  const params = useSearchParams();
  const season = params.get("season");
  const club = params.get("club");

  useEffect(() => {
    const s = useDraftStore.getState();
    // Arriving at free play: close any daily/career/duel session, but keep an in-progress free draft.
    if (s.mode !== "free") s.startFree();
    if ((season || club) && useDraftStore.getState().draft.picks.length === 0) {
      const st = useDraftStore.getState();
      void st.initData().then(() => {
        const cur = useDraftStore.getState();
        const f = {
          season: season ?? undefined,
          clubSlug: club ?? undefined,
          label: season ?? club ?? "",
        };
        const pool = filterPool(cur.clubSeasons, f);
        if (pool.length > 0) {
          cur.setPoolFilter({ ...f, label: season ?? pool[pool.length - 1].clubName });
        }
      });
    }
  }, [season, club]);

  return <GameFlow />;
}

export default function DraftPage() {
  return (
    <Suspense fallback={null}>
      <DraftInner />
    </Suspense>
  );
}
