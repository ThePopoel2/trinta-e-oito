"use client";
import { useState } from "react";
import { getFounder, saveFounder, getTheme, setTheme, ThemeName } from "@/state/storage";
import { useClientValue } from "@/state/useClientValue";
import { ClubEditor } from "@/components/ClubEditor";

const CHECKOUT_URL = process.env.NEXT_PUBLIC_CHECKOUT_URL;
const TIP_URL = process.env.NEXT_PUBLIC_TIP_URL;

const THEMES: { id: ThemeName; name: string; blurb: string; swatch: string }[] = [
  { id: "default", name: "Pitch Night", blurb: "The original floodlit look", swatch: "oklch(0.24 0.024 163)" },
  { id: "away", name: "Away Kit", blurb: "Cold slate, midweek away end", swatch: "oklch(0.24 0.027 256)" },
  { id: "classic", name: "Classic '94", blurb: "Brighter, mossier, older", swatch: "oklch(0.27 0.038 151)" },
  { id: "golden", name: "Golden Era", blurb: "Bronze and trophy light", swatch: "oklch(0.245 0.024 82)" },
];

const PERKS: [string, string][] = [
  ["Themes", "Four full looks for the whole game, switch anytime"],
  ["Golden dice", "Your roll, gilded"],
  ["Free-play comforts", "6 rerolls and pick-undo in free mode (daily stays fair for everyone)"],
  ["Founder flair", "A star on your shared results, and on the global leaderboard when it arrives"],
];

export default function SupporterPage() {
  const [tick, setTick] = useState(0);
  const founder = useClientValue(() => getFounder(), null, [tick]);
  const theme = useClientValue(getTheme, "default" as ThemeName, [tick]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function redeem() {
    const key = input.trim();
    if (!key || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const data = (await res.json()) as { valid: boolean; error?: string };
      if (!data.valid) {
        setError(data.error ?? "That key was not accepted.");
        return;
      }
      saveFounder(key.toUpperCase());
      setInput("");
      setTick((t) => t + 1);
    } catch {
      setError("Could not reach the license server. Try again in a minute.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-10 px-5 py-10">
      <header className="text-center">
        <p className="chip-skew bg-gold text-pitch-900">
          <span>Founders Pass</span>
        </p>
        <h1 className="mt-4 font-display text-3xl font-bold">
          {founder ? "You are a Founder ★" : "Keep 38-0 free for everyone"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-chalk-dim">
          {founder
            ? "Thank you. Every theme and comfort below is yours."
            : "The game is free, complete, and ad-free. A one-time 2.99 supports hosting and development, and unlocks the extras below. Nothing competitive is ever sold."}
        </p>
      </header>

      <section className="grid gap-px overflow-hidden rounded-2xl border border-pitch-600/60 bg-pitch-600/40 sm:grid-cols-2">
        {PERKS.map(([title, copy]) => (
          <div key={title} className="bg-pitch-850 p-5">
            <h3 className="font-display font-semibold text-gold">{title}</h3>
            <p className="mt-1 text-sm text-chalk-dim">{copy}</p>
          </div>
        ))}
      </section>

      {!founder && (
        <section className="space-y-4 text-center">
          {CHECKOUT_URL ? (
            <a
              href={CHECKOUT_URL}
              className="inline-block rounded-full bg-gold px-8 py-3.5 font-semibold text-pitch-900 transition-transform duration-300 hover:scale-[1.04]"
            >
              Get the Founders Pass · 2.99 €
            </a>
          ) : (
            <p className="rounded-xl border border-pitch-600/50 bg-pitch-850 px-4 py-3 text-xs text-chalk-dim/70">
              Purchases are not wired up yet. If you already have a key, redeem it below.
            </p>
          )}

          <div className="mx-auto flex max-w-sm items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="License key from your receipt"
              className="min-w-0 flex-1 rounded-lg bg-pitch-700 px-3 py-2.5 font-mono text-sm text-chalk outline-none ring-1 ring-pitch-600 focus:ring-grass/60"
            />
            <button
              onClick={redeem}
              disabled={!input.trim() || busy}
              className="rounded-full border border-pitch-600 bg-pitch-700 px-4 py-2.5 text-sm text-chalk hover:border-gold/60 disabled:opacity-40"
            >
              {busy ? "Checking…" : "Redeem"}
            </button>
          </div>
          {error && <p className="text-xs text-rust">{error}</p>}
          <p className="text-[11px] text-chalk-dim/60">
            The key is in your purchase receipt. Gift keys (38-…) work here too.
          </p>
        </section>
      )}

      {TIP_URL && (
        <section className="rounded-2xl border border-pitch-600/50 bg-pitch-850 px-5 py-4 text-center">
          <p className="text-sm text-chalk-dim">
            Not after the extras, just want to say thanks?{" "}
            <a
              href={TIP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-gold underline-offset-4 hover:underline"
            >
              Buy me a coffee ☕
            </a>
          </p>
        </section>
      )}

      <ClubEditor />

      <section>
        <h2 className="font-display text-lg font-semibold">Themes</h2>
        <p className="mt-1 text-sm text-chalk-dim">
          {founder ? "Applies instantly, everywhere." : "Unlocked with the Founders Pass."}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THEMES.map((t) => {
            const active = theme === t.id;
            const locked = !founder && t.id !== "default";
            return (
              <button
                key={t.id}
                disabled={locked}
                onClick={() => {
                  setTheme(t.id);
                  setTick((x) => x + 1);
                }}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  active ? "border-gold/70 bg-pitch-800" : "border-pitch-600/60 bg-pitch-850 hover:border-grass/50"
                } ${locked ? "cursor-not-allowed opacity-45" : ""}`}
              >
                <span className="block h-8 w-full rounded-md" style={{ background: t.swatch }} />
                <span className="mt-2 block text-sm font-semibold text-chalk">
                  {t.name} {active && <span className="text-gold">●</span>} {locked && "🔒"}
                </span>
                <span className="block text-[11px] text-chalk-dim">{t.blurb}</span>
              </button>
            );
          })}
        </div>
      </section>

      <p className="text-center text-[11px] leading-relaxed text-chalk-dim/60">
        One-time purchase, no subscription, no ads, no tracking. The daily challenge is identical
        for everyone, paid or not. Pass status is stored on this device until accounts arrive.
      </p>
    </div>
  );
}
