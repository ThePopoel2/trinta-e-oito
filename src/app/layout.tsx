import type { Metadata } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const display = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-space" });
const body = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "38-0 — go unbeaten, go perfect",
  description:
    "Draft an XI from football history and play a 38-game season. Can you go unbeaten, and perfect? Names and facts only.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-20 border-b border-pitch-600/60 bg-pitch-900/80 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
            <Link href="/" className="font-display text-lg font-bold tracking-tight tnum">
              38<span className="text-gold">·</span>0
            </Link>
            <nav className="flex items-center gap-4 text-sm sm:gap-5">
              <Link href="/daily" className="font-medium text-gold transition-colors hover:text-gold/80">
                Daily
              </Link>
              <Link href="/draft" className="text-chalk-dim transition-colors hover:text-chalk">
                Play
              </Link>
              <Link href="/career" className="text-chalk-dim transition-colors hover:text-chalk">
                Career
              </Link>
              <Link href="/duel" className="text-chalk-dim transition-colors hover:text-chalk">
                Duel
              </Link>
              <Link href="/history" className="text-chalk-dim transition-colors hover:text-chalk">
                Stats
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-pitch-600/50 px-5 py-6 text-center text-[11px] leading-relaxed text-chalk-dim/70">
          Names and facts only. No photos, crests, or kits. Not affiliated with any club, league, or
          person. Ratings are original, computed from public record.
        </footer>
      </body>
    </html>
  );
}
