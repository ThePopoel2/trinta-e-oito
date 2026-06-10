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
