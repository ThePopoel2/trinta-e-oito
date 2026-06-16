import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter, Anton } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Link from "next/link";
import { NavLinks } from "@/components/NavLinks";
import { BottomNav } from "@/components/BottomNav";
import { SoundToggle } from "@/components/SoundToggle";
import { SWRegister } from "@/components/SWRegister";
import { SupportLink } from "@/components/Support";
import { LangProvider, T } from "@/components/LangProvider";
import { LangPicker } from "@/components/LangPicker";
import { TIP_URL } from "@/lib/site";
import "./globals.css";

const SUPABASE_ORIGIN = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL.trim()).origin
  : null;

const display = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-space" });
const body = Inter({ subsets: ["latin"], variable: "--font-inter" });
const poster = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton" });

const DESCRIPTION =
  "Free browser football game. Draft an XI from 35 years of real football history and chase the impossible perfect season: 38 wins, 0 draws, 0 losses.";

import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "38-0: the unbeaten season - free football draft game", template: "%s · 38-0" },
  description: DESCRIPTION,
  keywords: [
    "football game", "soccer game", "football draft game", "fantasy football draft",
    "football simulation", "daily football puzzle", "football history game", "browser football game",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "38-0: the unbeaten season",
    description: DESCRIPTION,
    siteName: "38-0",
    type: "website",
    locale: "en",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "38-0: the unbeaten season",
    description: DESCRIPTION,
  },
  // paste the Search Console HTML-tag code into this Vercel env var to verify
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

const WEBSITE_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "38-0",
  url: SITE_URL,
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/records?q={search_term_string}` },
    "query-input": "required name=search_term_string",
  },
};

const ORG_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "38-0",
  url: SITE_URL,
  logo: `${SITE_URL}/kofi/avatar`,
  description:
    "38-0 is a free, independent browser football game built on open data: draft real historic squads and chase a perfect season.",
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "VideoGame",
  name: "38-0: the unbeaten season",
  url: SITE_URL,
  description: DESCRIPTION,
  genre: ["Sports", "Simulation", "Puzzle"],
  gamePlatform: "Web Browser",
  applicationCategory: "Game",
  operatingSystem: "Any",
  isAccessibleForFree: true,
  inLanguage: "en",
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
};

export const viewport: Viewport = {
  themeColor: "#0c2018",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${poster.variable} h-full antialiased`}>
      <head>{SUPABASE_ORIGIN && <link rel="preconnect" href={SUPABASE_ORIGIN} crossOrigin="anonymous" />}</head>
      <body className="flex min-h-full flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_LD) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_LD) }} />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('t38.theme');if(t)document.documentElement.dataset.theme=t}catch(e){}",
          }}
        />
        <LangProvider>
        <header className="sticky top-0 z-20 border-b border-pitch-600/60 bg-pitch-900/85 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-2.5">
            <Link href="/" className="group flex items-baseline gap-2">
              <span className="font-poster text-2xl leading-none tracking-wide text-chalk">
                38<span className="text-gold">–</span>0
              </span>
              <span className="hidden text-[9px] uppercase tracking-[0.3em] text-chalk-dim/60 md:inline">
                the unbeaten season
              </span>
            </Link>
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="hidden sm:block">
                <NavLinks />
              </div>
              <SupportLink />
              <LangPicker />
              <SoundToggle />
              <Link
                href="/supporter"
                aria-label="Founders Pass"
                title="Founders Pass"
                className="grid h-10 w-10 place-items-center rounded-full text-gold/70 transition-colors hover:text-gold"
              >
                ★
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <BottomNav />
        <SWRegister />
        <Analytics />

        <footer className="space-y-2 border-t border-pitch-600/50 px-5 py-6 text-center text-[11px] leading-relaxed text-chalk-dim/70">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            {[
              ["premier-league", "Premier League"],
              ["la-liga", "La Liga"],
              ["serie-a", "Serie A"],
              ["bundesliga", "Bundesliga"],
              ["ligue-1", "Ligue 1"],
              ["j1-league", "J1 League"],
            ].map(([slug, name]) => (
              <Link key={slug} href={`/leagues/${slug}`} className="hover:text-chalk">
                {name}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            {[
              ["/best-xi", "Best XIs"],
              ["/nations", "Nations"],
              ["/versus", "Head-to-heads"],
              ["/records", "Record book"],
              ["/alternatives", "Free alternatives"],
              ["/methodology", "Methodology"],
              ["/open-data", "Open data"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="hover:text-chalk">
                {label}
              </Link>
            ))}
          </div>
          {TIP_URL && (
            <p>
              38-0 is free and ad-free, run by one person.{" "}
              <a
                href={TIP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-gold underline-offset-2 hover:underline"
              >
                ☕ Support the server costs on Ko-fi
              </a>
            </p>
          )}
          <p>
            <T k="footer.disclaimer">
              Names and facts only. No photos, crests, or kits. Not affiliated with any club, league, or
              person. Ratings are original, computed from public record.
            </T>{" "}
            <Link href="/about" className="text-chalk-dim underline-offset-2 hover:text-chalk hover:underline">
              <T k="footer.about">About &amp; privacy</T>
            </Link>
          </p>
        </footer>
        </LangProvider>
      </body>
    </html>
  );
}
