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
      className="reveal mt-6 flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-grass/40 bg-grass/5 px-5 py-3 text-left transition-colors hover:border-grass/70"
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-chalk">
          Unfinished draft · {n}/11 signed
        </span>
        <span className="block text-xs text-chalk-dim">
          {saved.mode === "daily" ? "Liga do Dia" : saved.poolFilter ? `Themed: ${saved.poolFilter.label}` : "Free play"}
        </span>
      </span>
      <span className="shrink-0 rounded-full bg-grass px-4 py-2 text-sm font-semibold text-pitch-900">
        Resume →
      </span>
    </Link>
  );
}
