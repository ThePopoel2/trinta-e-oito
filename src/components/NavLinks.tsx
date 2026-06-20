"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { translate } from "@/lib/i18n";
import { useLocale } from "./LangProvider";

const LINKS: [href: string, label: string, key: string][] = [
  ["/daily", "Daily", "nav.daily"],
  ["/play", "Play", "nav.play"],
  ["/your-club", "Your Club", "nav.club"],
  ["/friends", "Friends", "nav.friends"],
  ["/records", "Records", "nav.records"],
  ["/history", "Stats", "nav.stats"],
];

export function NavLinks() {
  const path = usePathname();
  const { locale } = useLocale();
  return (
    <nav className="flex items-center gap-3.5 text-sm sm:gap-5">
      {LINKS.map(([href, label, key]) => {
        const active =
          path === href ||
          (href === "/play" &&
            ["/draft", "/gauntlet", "/career", "/duel", "/challenge", "/cup", "/weekly", "/puzzle", "/grid", "/liar"].includes(path)) ||
          (href === "/your-club" && path === "/album");
        // Daily is the flagship — gold-accented so it stands out.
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
            {translate(key, locale) ?? label}
            {active && (
              <span className="absolute -bottom-[9px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-grass" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
