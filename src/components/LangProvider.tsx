"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { Locale, LOCALES, translate } from "@/lib/i18n";

interface LangCtx {
  locale: Locale;
  setLocale: (l: Locale) => void;
}
const Ctx = createContext<LangCtx>({ locale: "en", setLocale: () => {} });

const KEY = "t38.lang";

export function LangProvider({ children }: { children: React.ReactNode }) {
  // Always start "en" so server and first client render match (no hydration
  // mismatch); swap to the saved/browser locale right after mount.
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const t = setTimeout(() => {
      let next: Locale | null = null;
      try {
        next = localStorage.getItem(KEY) as Locale | null;
      } catch {
        /* private mode */
      }
      if (!next) {
        const nav = (typeof navigator !== "undefined" ? navigator.language : "en").slice(0, 2);
        if (LOCALES.some((l) => l.code === nav)) next = nav as Locale;
      }
      if (next && next !== "en") {
        setLocaleState(next);
        document.documentElement.lang = next;
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  function setLocale(l: Locale) {
    setLocaleState(l);
    document.documentElement.lang = l;
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
  }

  return <Ctx.Provider value={{ locale, setLocale }}>{children}</Ctx.Provider>;
}

export function useLocale() {
  return useContext(Ctx);
}

/** Translate a key, falling back to the English children (which is what the
 * server renders, so search engines and no-JS users always get English). */
export function T({ k, children }: { k: string; children: React.ReactNode }) {
  const { locale } = useLocale();
  if (locale === "en") return <>{children}</>;
  const s = translate(k, locale);
  return <>{s ?? children}</>;
}
