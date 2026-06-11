"use client";
import { useState } from "react";
import { getClub, saveClub, getFounder, DEFAULT_CLUB } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { ClubBadge, BADGE_SHAPES, FREE_SHAPES } from "./ClubBadge";

const FREE_COLORS = ["#19A974", "#E8B931", "#E5484D", "#F4F6F5", "#3B82F6", "#0B1F17"];
const FOUNDER_COLORS = [...FREE_COLORS, "#A855F7", "#F97316", "#14B8A6", "#EC4899", "#84CC16", "#94A3B8"];

export function ClubEditor() {
  const [tick, setTick] = useState(0);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const club = useClientValue(getClub, DEFAULT_CLUB, [tick]);
  const founder = useClientValue(() => Boolean(getFounder()), false, [tick]);
  const colors = founder ? FOUNDER_COLORS : FREE_COLORS;
  const shapes = founder ? [...BADGE_SHAPES] : [...BADGE_SHAPES]; // all visible, premium locked below

  function update(patch: Partial<typeof club>) {
    saveClub({ ...club, ...patch });
    setTick((t) => t + 1);
  }

  return (
    <section>
      <h2 className="font-display text-lg font-semibold">Your club</h2>
      <p className="mt-1 text-sm text-chalk-dim">
        Name your XI and pick its colors. It appears on scoreboards, tables, and shared results.
      </p>

      <div className="mt-4 flex items-center gap-3 rounded-xl border border-pitch-600/60 bg-pitch-850 p-4">
        <ClubBadge shape={club.badge} c1={club.c1} c2={club.c2} size={34} />
        <input
          value={nameDraft ?? club.name}
          onChange={(e) => {
            const v = e.target.value.slice(0, 22);
            setNameDraft(v);
            saveClub({ ...getClub(), name: v.trim() || "Your XI" });
          }}
          onBlur={() => {
            setNameDraft(null);
            setTick((t) => t + 1);
          }}
          maxLength={22}
          placeholder="Your XI"
          className="min-w-0 flex-1 rounded-lg bg-pitch-700 px-3 py-2 font-display text-base font-semibold text-chalk outline-none ring-1 ring-pitch-600 focus:ring-grass/60"
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 text-[11px] uppercase tracking-wider text-chalk-dim">Primary</div>
          <div className="flex flex-wrap gap-1.5">
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => update({ c1: c })}
                aria-label={`Primary ${c}`}
                className={`h-7 w-7 rounded-full border-2 ${club.c1 === c ? "border-chalk" : "border-transparent"}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-[11px] uppercase tracking-wider text-chalk-dim">Secondary</div>
          <div className="flex flex-wrap gap-1.5">
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => update({ c2: c })}
                aria-label={`Secondary ${c}`}
                className={`h-7 w-7 rounded-full border-2 ${club.c2 === c ? "border-chalk" : "border-transparent"}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1.5 text-[11px] uppercase tracking-wider text-chalk-dim">Badge</div>
        <div className="flex flex-wrap gap-2">
          {shapes.map((shape) => {
            const locked = !founder && !FREE_SHAPES.includes(shape);
            const active = club.badge === shape;
            return (
              <button
                key={shape}
                disabled={locked}
                onClick={() => update({ badge: shape })}
                title={locked ? "Founders Pass badge" : shape}
                className={`grid h-12 w-12 place-items-center rounded-xl border ${
                  active ? "border-gold/70 bg-pitch-800" : "border-pitch-600/60 bg-pitch-850"
                } ${locked ? "cursor-not-allowed opacity-40" : "hover:border-grass/50"}`}
              >
                <ClubBadge shape={shape} c1={club.c1} c2={club.c2} size={26} />
              </button>
            );
          })}
        </div>
        {!founder && <p className="mt-1.5 text-[11px] text-chalk-dim/60">More badge shapes and colors come with the Founders Pass.</p>}
      </div>
    </section>
  );
}
