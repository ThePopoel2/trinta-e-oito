import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-5xl font-extrabold tracking-tight text-[#F4F6F5]">
        38<span className="text-[#E8B931]">-</span>0
      </h1>
      <p className="max-w-md text-emerald-200/70">
        Draft an XI from football history. Play a 38-game season. Can you go unbeaten — and perfect?
      </p>
      <Link
        href="/draft"
        className="rounded-xl bg-emerald-600 px-6 py-3 text-lg font-bold text-black hover:bg-emerald-500"
      >
        Start a draft
      </Link>
      <p className="text-xs text-emerald-200/40">
        Prototype · fictional players · not affiliated with any club, league, or person.
      </p>
    </main>
  );
}
