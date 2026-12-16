"use client";
import Link from "next/link";
import { useClientValue } from "@/state/useClientValue";

interface SavedDraftPeek {
  mode: string;
  draft?: { picks?: unknown[] };
  poolFilter?: { label: string } | null;
}

function peekSavedDraft(): SavedDraftPeek | null {
  try {
    const raw = localStorage.getItem("t38.draft.v1");
    if (!raw) return null;
    const s = JSON.parse(raw) as SavedDraftPeek;
    return (s.draft?.picks?.length ?? 0) > 0 ? s : null;
  } catch {
    return null;
  }
}

/** Home-page resume card: an unfinished draft is one tap away. */
export function ResumeCard() {
  const saved = useClientValue(peekSavedDraft, null);
  if (!saved) return null;
  const n = saved.draft?.picks?.length ?? 0;
  const href = saved.mode === "daily" ? "/daily" : "/draft";
  return (
    <Link
      href={href}
      className="wipe-in group mt-4 flex min-h-12 w-full items-stretch text-left"
      aria-label={`Resume unfinished draft, ${n} of 11 signed`}
    >
      <span className="flex items-center gap-2 bg-rust px-3 font-poster text-sm tracking-[0.16em] text-chalk">
        <span className="live-dot h-1.5 w-1.5 rounded-full bg-chalk" />
        LIVE
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center bg-chalk px-3 py-1.5 text-pitch-900">
        <span className="truncate font-poster text-lg uppercase leading-tight">
          {saved.mode === "daily" ? "Liga do Dia" : saved.poolFilter ? saved.poolFilter.label : "Free play"}
        </span>
      </span>
      <span className="flex items-center bg-grass px-3 font-poster text-2xl text-pitch-900 tnum">{n}/11</span>
      <span className="flex items-center bg-pitch-700 px-4 text-sm font-semibold text-chalk transition-colors group-hover:text-grass">
        Resume →
      </span>
    </Link>
  );
}
