"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useDraftStore } from "@/state/draftStore";
import { getAlbum, Sticker } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";

interface Bucket {
  league: string;
  era: number;
  total: number;
  have: Sticker[];
}

export default function AlbumPage() {
  const { clubSeasons, dataLoaded, initData } = useDraftStore();
  const album = useClientValue(getAlbum, {} as Record<string, Sticker>);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    initData();
  }, [initData]);

  const buckets = useMemo<Bucket[]>(() => {
    // denominator: unique player names per (league, era) across the whole record book
    const totals = new Map<string, Set<string>>();
    for (const cs of clubSeasons) {
      const k = `${cs.league ?? "Big-5"}|${cs.era}`;
      let set = totals.get(k);
      if (!set) {
        set = new Set();
        totals.set(k, set);
      }
      for (const p of cs.players) set.add(p.name);
    }
    const haveBy = new Map<string, Sticker[]>();
    for (const s of Object.values(album)) {
      const k = `${s.l}|${s.e}`;
      const arr = haveBy.get(k) ?? [];
      arr.push(s);
      haveBy.set(k, arr);
    }
    return [...totals.entries()]
      .map(([k, names]) => {
        const [league, era] = k.split("|");
        const have = (haveBy.get(k) ?? []).sort((a, b) => b.o - a.o);
        return { league, era: Number(era), total: names.size, have };
      })
      .sort((a, b) => a.league.localeCompare(b.league) || a.era - b.era);
  }, [clubSeasons, album]);

  const collected = Object.keys(album).length;
  const totalAll = buckets.reduce((s, b) => s + b.total, 0);

  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      <p className="chip-skew bg-gold text-pitch-900">
        <span>Sticker album</span>
      </p>
      <h1 className="mt-3 font-display text-2xl font-bold">Every player you have ever fielded</h1>
      <p className="mt-1 text-sm text-chalk-dim">
        {collected === 0
          ? "Draft an XI in any mode and your players land here."
          : `${collected.toLocaleString()} stickers collected${dataLoaded ? ` of ${totalAll.toLocaleString()}` : ""}.`}
      </p>

      {collected === 0 && (
        <Link href="/play" className="mt-5 inline-block rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900">
          Start collecting →
        </Link>
      )}

      {dataLoaded && collected > 0 && (
        <div className="mt-6 space-y-2">
          {buckets.map((b) => {
            const k = `${b.league}|${b.era}`;
            const pct = b.total > 0 ? (b.have.length / b.total) * 100 : 0;
            const isOpen = open === k;
            return (
              <div key={k} className="overflow-hidden rounded-xl border border-pitch-600/60 bg-pitch-850">
                <button onClick={() => setOpen(isOpen ? null : k)} className="w-full px-4 py-3 text-left">
                  <div className="flex items-baseline justify-between">
                    <span className="font-display font-semibold">
                      {b.league} <span className="text-chalk-dim">{b.era}s</span>
                    </span>
                    <span className="font-display text-sm tnum text-chalk-dim">
                      {b.have.length}/{b.total}
                    </span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-pitch-700">
                    <div className="h-full rounded-full bg-gold/80" style={{ width: `${pct}%` }} />
                  </div>
                </button>
                {isOpen && (
                  <div className="flex flex-wrap gap-1.5 border-t border-pitch-700/50 p-3">
                    {b.have.length === 0 && <span className="text-xs text-chalk-dim/60">No stickers here yet.</span>}
                    {b.have.map((s) => (
                      <span
                        key={s.n}
                        className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                          s.o >= 90
                            ? "border border-gold/60 bg-gold/15 text-gold"
                            : "border border-pitch-600/60 bg-pitch-800 text-chalk"
                        }`}
                        title={`best OVR ${s.o}`}
                      >
                        {s.n} <span className="font-display tnum opacity-70">{s.o}</span>
                      </span>
                    ))}
                    {b.have.length < b.total && (
                      <span className="self-center text-[11px] text-chalk-dim/50">
                        +{(b.total - b.have.length).toLocaleString()} still out there
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
