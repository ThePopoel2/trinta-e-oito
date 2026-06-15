"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { translate } from "@/lib/i18n";
import { useLocale } from "./LangProvider";

/** Mobile tab bar — the native football-app pattern. Hidden on sm+ where the
 * top nav takes over. One consistent icon vocabulary: 24px, 1.8 stroke, round. */

function Icon({ d, filled }: { d: string; filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

const TABS: { href: string; label: string; tkey: string; d: string; also?: string[] }[] = [
  // calendar with a marked day
  { href: "/daily", label: "Daily", tkey: "nav.daily", d: "M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm6.5 7h2v2h-2z" },
  // play triangle in a ring
  {
    href: "/play",
    label: "Play",
    tkey: "nav.play",
    d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM10 8.7v6.6l5.4-3.3z",
    also: ["/draft", "/gauntlet", "/career", "/duel", "/challenge", "/cup", "/weekly"],
  },
  // question block
  { href: "/puzzle", label: "Puzzle", tkey: "nav.puzzle", d: "M9.3 9a2.8 2.8 0 1 1 4.1 2.5c-.9.5-1.4 1-1.4 2V14M12 17.2v.1M4 4h16v16H4z" },
  // two figures
  { href: "/friends", label: "Friends", tkey: "nav.friends", d: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5 9c0-2.8 2.2-5 5-5s5 2.2 5 5M17 10a2.5 2.5 0 1 0-1.5-4.5M16 15c2.3.3 4 2 4 4.5" },
  // podium bars
  { href: "/history", label: "Stats", tkey: "nav.stats", d: "M5 20v-6m7 6V5m7 15v-10" },
];

export function BottomNav() {
  const path = usePathname();
  const { locale } = useLocale();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-pitch-600/60 bg-pitch-900/95 backdrop-blur sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid h-[3.75rem] grid-cols-5">
        {TABS.map((t) => {
          const active = path === t.href || (t.also?.includes(path) ?? false);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors duration-200 ${
                active ? "text-grass" : "text-chalk-dim/70 active:text-chalk"
              }`}
            >
              {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-grass" />}
              <Icon d={t.d} />
              <span className="text-[10px] font-medium tracking-wide">{translate(t.tkey, locale) ?? t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
