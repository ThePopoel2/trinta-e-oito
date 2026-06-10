import Link from "next/link";
import { HomeStats } from "@/components/HomeStats";

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-5">
      <section className="flex flex-col items-center pt-20 pb-16 text-center sm:pt-28">
        <p className="mb-6 text-xs uppercase tracking-[0.35em] text-grass">
          Draft · Simulate · Go unbeaten
        </p>

        <h1 className="font-display text-[clamp(4.5rem,22vw,12rem)] font-bold leading-[0.82] tracking-tighter tnum">
          38<span className="text-gold">–</span>0
        </h1>

        <p className="mt-8 max-w-xl text-balance text-lg text-chalk-dim">
          Assemble an XI from football history, then play a full 38-game season against the legends.
          Thirty-eight wins. Zero losses. Zero draws. One slip and perfection is gone for good.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/daily"
            className="rounded-full bg-gold px-8 py-3.5 text-base font-semibold text-pitch-900 transition-transform duration-300 hover:scale-[1.03]"
          >
            Today&apos;s challenge
          </Link>
          <Link
            href="/draft"
            className="rounded-full border border-pitch-600 bg-pitch-800 px-8 py-3.5 text-base font-semibold text-chalk transition-colors duration-300 hover:border-grass/60"
          >
            Free play
          </Link>
        </div>

        <HomeStats />

        <ol className="mt-12 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 font-display text-sm tracking-wide">
          <li className="text-chalk-dim">Champion</li>
          <li className="text-pitch-600">→</li>
          <li className="text-chalk">Invincible</li>
          <li className="text-pitch-600">→</li>
          <li className="text-gold">Perfect</li>
        </ol>
      </section>

      <section className="grid gap-px overflow-hidden rounded-2xl border border-pitch-600/60 bg-pitch-600/40 sm:grid-cols-3">
        {[
          ["Roll the dice", "Each roll lands on a real club-season, 1992 to today, six leagues."],
          ["Draft your XI", "Pick one real player from that squad into an open slot. Build chemistry."],
          ["Chase 38-0", "Play the season match by match. Watch the table. Hold your nerve."],
        ].map(([title, copy], i) => (
          <div key={title} className="bg-pitch-850 p-6">
            <div className="font-display text-sm text-grass tnum">0{i + 1}</div>
            <h3 className="mt-2 font-display text-lg font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-chalk-dim">{copy}</p>
          </div>
        ))}
      </section>

      <div className="h-20" />
    </div>
  );
}
