import { TIP_URL } from "@/lib/site";
import { T } from "@/components/LangProvider";

/** Compact header support link (only renders when a Ko-fi URL is set).
 * Always visible: icon-only on phones, icon + label from sm up. */
export function SupportLink() {
  if (!TIP_URL) return null;
  return (
    <a
      href={TIP_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="Support the server costs on Ko-fi"
      className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1.5 text-xs font-semibold text-gold ring-1 ring-gold/40 transition-colors hover:bg-gold hover:text-pitch-900 sm:px-3"
    >
      ☕<span className="hidden sm:inline">Support</span>
    </a>
  );
}

/** Full support panel: the honest ask. Used on the supporter page and home. */
export function SupportPanel() {
  if (!TIP_URL) return null;
  return (
    <section className="rounded-2xl border border-gold/30 bg-gold/5 px-5 py-5 text-center">
      <h2 className="font-display text-lg font-semibold text-gold">
        <T k="support.title">Keep 38-0 online</T>
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-chalk-dim">
        <T k="support.body">
          This is one person, no ads, no investors. Hosting and the database cost real money every
          month. If the game gave you a good ten minutes, a coffee keeps the floodlights on.
        </T>
      </p>
      <a
        href={TIP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-block rounded-full bg-gold px-7 py-3 font-semibold text-pitch-900 transition-transform duration-300 hover:scale-[1.04]"
      >
        <T k="support.cta">☕ Buy me a coffee</T>
      </a>
    </section>
  );
}
