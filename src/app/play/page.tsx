import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Game modes" };

const MODES: { href: string; name: string; copy: string; accent: string }[] = [
  {
    href: "/draft",
    name: "Free play",
    copy: "Classic draft, or flip on Budget rules: a squad cap that makes every star cost you depth.",
    accent: "text-grass",
  },
  {
    href: "/gauntlet",
    name: "Gauntlet",
    copy: "History's best, back to back. Win or it's over. Short, brutal, perfect for one more run.",
    accent: "text-rust",
  },
  {
    href: "/cup",
    name: "Continental Cup",
    copy: "Group of four, then two-legged knockouts against the giants. Aggregate rules, penalties, a final.",
    accent: "text-gold",
  },
  {
    href: "/weekly",
    name: "The Weekly",
    copy: "One shared seed and a rotating ruleset, Monday to Sunday. Constraints are where drafting skill shows.",
    accent: "text-grass",
  },
  {
    href: "/career",
    name: "Career",
    copy: "Survive season after season while your squad churns beneath you. Prestige escalates.",
    accent: "text-gold",
  },
  {
    href: "/duel",
    name: "Duel",
    copy: "Two managers, one device, identical dice. Draft better, manage better, win.",
    accent: "text-chalk",
  },
];

export default function PlayPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="font-display text-2xl font-bold">Pick your game</h1>
      <p className="mt-1 text-sm text-chalk-dim">
        Every mode drafts from the full record book. Finish a free-play run to challenge a friend with the same dice.
      </p>
      <section className="mb-8">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-grass">Today&apos;s games</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {([
            ["/daily", "Liga do Dia", "Everyone's dealt the same dice. Top the global table."],
            ["/puzzle", "Guess the XI", "Name the mystery squad from its players."],
            ["/grid", "Daily Grid", "A 3×3 of clubs and nations. Nine guesses."],
            ["/liar", "Liar's XI", "One player never wore the shirt. Spot the impostor."],
          ] as const).map(([href, name, copy]) => (
            <Link key={href} href={href} className="rounded-xl border border-gold/30 bg-gold/5 p-4 transition-colors hover:border-gold/60">
              <div className="font-display font-semibold text-gold">{name}</div>
              <p className="mt-1 text-sm leading-snug text-chalk-dim">{copy}</p>
            </Link>
          ))}
        </div>
      </section>
      <div className="mt-6 space-y-3">
        {MODES.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="block rounded-2xl border border-pitch-600/60 bg-pitch-850 p-5 transition-colors hover:border-grass/50"
          >
            <span className={`font-display text-lg font-bold ${m.accent}`}>{m.name} →</span>
            <p className="mt-1 text-sm text-chalk-dim">{m.copy}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
