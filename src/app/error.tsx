"use client";
import Link from "next/link";

/** Friendly crash screen instead of a white page. */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md px-5 py-20 text-center">
      <p className="font-poster text-6xl uppercase leading-none tracking-wide text-rust">Abandoned</p>
      <p className="mt-4 text-sm text-chalk-dim">
        Something went wrong on the pitch. Your saved progress is safe.
      </p>
      <div className="mt-7 flex justify-center gap-2">
        <button onClick={reset} className="rounded-full bg-grass px-6 py-2.5 font-semibold text-pitch-900">
          Restart the matchday
        </button>
        <Link href="/" className="rounded-full border border-pitch-600 bg-pitch-700 px-5 py-2.5 text-sm text-chalk">
          Home
        </Link>
      </div>
    </div>
  );
}
