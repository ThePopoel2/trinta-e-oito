"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ClubSeason } from "@/engine";
import { useDraftStore } from "@/state/draftStore";
import { ovrTextClass } from "@/components/tokens";
import { fold } from "@/lib/fold";
import { displayName } from "@/lib/displayName";

interface PlayerSeasonRow {
  cs: ClubSeason;
  ovr: number;
  pos: string;
}

function RecordBookInner() {
  const { clubSeasons, dataLoaded, teamCount, initData } = useDraftStore();
  const params = useSearchParams();
  const [q, setQ] = useState(() => params.get("q") ?? "");
  const [player, setPlayer] = useState<string | null>(null);
  const [club, setClub] = useState<ClubSeason | null>(null);

  useEffect(() => {
    initData();
  }, [initData]);

  const query = fold(q.trim());

  // careers merge across accent variants ("Thomas Muller" curated + "Thomas Müller" open data)
  const playerHits = useMemo(() => {
    if (query.length < 3) return [];
    const byKey = new Map<string, { display: string; seasons: number; peak: number }>();
    for (const cs of clubSeasons) {
      for (const p of cs.players) {
        const key = fold(p.name);
        if (!key.includes(query)) continue;
        const e = byKey.get(key) ?? { display: p.name, seasons: 0, peak: 0 };
        e.seasons++;
        e.peak = Math.max(e.peak, p.rating.ovr);
        // prefer the accented spelling for display
        if (p.name !== e.display && p.name.normalize("NFD").length > e.display.normalize("NFD").length) e.display = p.name;
        byKey.set(key, e);
      }
    }
    return [...byKey.values()].sort((a, b) => b.peak - a.peak).slice(0, 20);
  }, [clubSeasons, query]);

  const clubHits = useMemo(() => {
    if (query.length < 3) return [];
    return clubSeasons
      .filter((c) => fold(c.clubName).includes(query))
      .sort((a, b) => a.clubName.localeCompare(b.clubName) || a.seasonLabel.localeCompare(b.seasonLabel))
      .slice(0, 30);
  }, [clubSeasons, query]);

  const playerSeasons: PlayerSeasonRow[] = useMemo(() => {
    if (!player) return [];
    const key = fold(player);
    const rows: PlayerSeasonRow[] = [];
    for (const cs of clubSeasons) {
      const p = cs.players.find((x) => fold(x.name) === key);
      if (p) rows.push({ cs, ovr: p.rating.ovr, pos: p.role ?? p.position });
    }
    return rows.sort((a, b) => a.cs.seasonLabel.localeCompare(b.cs.seasonLabel));
  }, [clubSeasons, player]);

  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="font-display text-2xl font-bold">The Record Book</h1>
      <p className="mt-1 text-sm text-chalk-dim">
        {dataLoaded ? `${teamCount.toLocaleString()} club-seasons, every squad searchable.` : "Loading the record book…"}
      </p>

      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPlayer(null);
          setClub(null);
        }}
        placeholder="Search a player or club (3+ letters)…"
        className="mt-4 w-full rounded-xl bg-pitch-700 px-4 py-3 text-chalk outline-none ring-1 ring-pitch-600 focus:ring-grass/60"
      />

      {/* player career view */}
      {player && (
        <section className="mt-6">
          <button onClick={() => setPlayer(null)} className="text-xs text-chalk-dim hover:text-chalk">
            ← back to results
          </button>
          <h2 className="mt-1 font-display text-xl font-bold">{displayName(player)}</h2>
          <ul className="mt-3 space-y-1">
            {playerSeasons.map((r) => (
              <li key={r.cs.id} className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm">
                <button onClick={() => { setClub(r.cs); setPlayer(null); }} className="truncate text-left hover:text-grass">
                  {r.cs.clubName}{" "}
                  <span className="text-chalk-dim">{r.cs.seasonLabel} · {r.cs.league} · {r.pos}</span>
                </button>
                <span className={`font-display font-bold tnum ${ovrTextClass(r.ovr)}`}>{r.ovr}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* club-season squad view */}
      {club && (
        <section className="mt-6">
          <button onClick={() => setClub(null)} className="text-xs text-chalk-dim hover:text-chalk">
            ← back
          </button>
          <h2 className="mt-1 font-display text-xl font-bold">
            {club.clubName} <span className="text-chalk-dim">{club.seasonLabel}</span>
          </h2>
          <p className="text-xs text-chalk-dim">{club.league}</p>
          <ul className="mt-3 grid gap-1 sm:grid-cols-2">
            {[...club.players]
              .sort((a, b) => b.rating.ovr - a.rating.ovr)
              .map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm">
                  <button onClick={() => { setPlayer(p.name); setClub(null); }} className="truncate text-left hover:text-grass">
                    {displayName(p.name)} <span className="text-chalk-dim">{p.role ?? p.position}</span>
                  </button>
                  <span className={`font-display font-bold tnum ${ovrTextClass(p.rating.ovr)}`}>{p.rating.ovr}</span>
                </li>
              ))}
          </ul>
        </section>
      )}

      {/* search results */}
      {!player && !club && query.length >= 3 && (
        <div className="mt-6 space-y-6">
          {playerHits.length > 0 && (
            <section>
              <h3 className="text-[11px] uppercase tracking-wider text-chalk-dim">Players</h3>
              <ul className="mt-2 space-y-1">
                {playerHits.map((e) => (
                  <li key={e.display}>
                    <button
                      onClick={() => setPlayer(e.display)}
                      className="flex w-full items-center justify-between rounded-lg bg-pitch-850 px-3 py-2 text-sm hover:bg-pitch-800"
                    >
                      <span className="truncate">{displayName(e.display)}</span>
                      <span className="shrink-0 text-chalk-dim">
                        {e.seasons} season{e.seasons === 1 ? "" : "s"} · peak{" "}
                        <span className={`font-display font-bold tnum ${ovrTextClass(e.peak)}`}>{e.peak}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {clubHits.length > 0 && (
            <section>
              <h3 className="text-[11px] uppercase tracking-wider text-chalk-dim">Club seasons</h3>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                {clubHits.map((c) => (
                  <li key={c.id}>
                    <button
                      onClick={() => setClub(c)}
                      className="w-full truncate rounded-lg bg-pitch-850 px-3 py-2 text-left text-sm hover:bg-pitch-800"
                    >
                      {c.clubName} <span className="text-chalk-dim">{c.seasonLabel}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {playerHits.length === 0 && clubHits.length === 0 && (
            <p className="text-sm text-chalk-dim">Nothing found{dataLoaded ? "" : " yet (still loading the database)"}.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function RecordBookPage() {
  return (
    <Suspense fallback={null}>
      <RecordBookInner />
    </Suspense>
  );
}
