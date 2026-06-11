"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS: [href: string, label: string][] = [
  ["/daily", "Daily"],
  ["/play", "Play"],
  ["/puzzle", "Puzzle"],
  ["/friends", "Friends"],
  ["/album", "Album"],
  ["/almanac", "Almanac"],
  ["/history", "Stats"],
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="flex items-center gap-3.5 text-sm sm:gap-5">
      {LINKS.map(([href, label]) => {
        const active =
          path === href ||
          (href === "/play" && ["/draft", "/gauntlet", "/career", "/duel", "/challenge", "/cup", "/weekly"].includes(path));
        const tone =
          href === "/daily"
            ? active
              ? "text-gold"
              : "text-gold/75 hover:text-gold"
            : active
            ? "text-chalk"
            : "text-chalk-dim hover:text-chalk";
        return (
          <Link key={href} href={href} className={`relative font-medium transition-colors duration-200 ${tone}`}>
            {label}
            {active && (
              <span className="absolute -bottom-[9px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-grass" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
