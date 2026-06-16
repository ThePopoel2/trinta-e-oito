"use client";
import { useState } from "react";
import { LOCALES } from "@/lib/i18n";
import { useLocale } from "./LangProvider";

/** Header globe dropdown to choose the interface language. */
export function LangPicker() {
  const { locale, setLocale } = useLocale();
  const [open, setOpen] = useState(false);
  const current = LOCALES.find((l) => l.code === locale) ?? LOCALES[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Choose language"
        aria-expanded={open}
        className="flex h-10 items-center gap-1 rounded-full px-2.5 text-sm text-chalk-dim transition-colors hover:text-chalk"
      >
        <span aria-hidden>🌐</span>
        <span className="hidden text-xs uppercase tracking-wide sm:inline">{current.code}</span>
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-30 cursor-default" aria-hidden onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-1.5 w-40 overflow-hidden rounded-xl border border-pitch-600/70 bg-pitch-800 py-1 shadow-xl">
            {LOCALES.map((l) => (
              <button
                key={l.code}
                onClick={() => {
                  setLocale(l.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-pitch-700 ${
                  l.code === locale ? "text-grass" : "text-chalk"
                }`}
              >
                <span aria-hidden>{l.flag}</span>
                {l.label}
                {l.code === locale && <span className="ml-auto text-grass">●</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
