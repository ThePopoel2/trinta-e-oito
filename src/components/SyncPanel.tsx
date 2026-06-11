"use client";
import { useRef, useState } from "react";
import { supabaseEnabled, pushTransfer, pullTransfer } from "@/lib/cloud";
import { takeSnapshot, applySnapshot, mergeSnapshots, downloadSave, importSaveFile, Snapshot } from "@/lib/sync";

/** Move progress between devices: single-use 15-minute codes, no accounts. */
export function SyncPanel({ onMerged }: { onMerged: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [enter, setEnter] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function link() {
    setBusy(true);
    setMsg(null);
    const res = await pushTransfer(takeSnapshot());
    setBusy(false);
    if (typeof res === "string") {
      setMsg({ ok: false, text: res });
      return;
    }
    setCode(res.code);
  }

  async function claim() {
    setBusy(true);
    setMsg(null);
    const res = await pullTransfer(enter);
    setBusy(false);
    if (typeof res === "string") {
      setMsg({ ok: false, text: res });
      return;
    }
    applySnapshot(mergeSnapshots(takeSnapshot(), res as Snapshot));
    setEnter("");
    setMsg({ ok: true, text: "Progress merged — this device now plays as the linked player." });
    onMerged();
  }

  async function onFile(f: File | null) {
    if (!f) return;
    const err = await importSaveFile(f);
    setMsg(err ? { ok: false, text: err } : { ok: true, text: "Save file merged." });
    if (!err) onMerged();
  }

  return (
    <section className="mt-10 rounded-2xl border border-pitch-600/60 bg-pitch-850 p-5">
      <h2 className="font-display text-base font-semibold">Devices &amp; save data</h2>
      <p className="mt-1 text-xs leading-relaxed text-chalk-dim">
        Move your progress to another device — no account needed. Streaks, stats, album and your
        leaderboard identity all come along; merging only ever adds.
      </p>

      {supabaseEnabled && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-chalk-dim">On your main device</div>
            {code ? (
              <div className="mt-2 rounded-xl border border-gold/40 bg-gold/5 p-3 text-center">
                <div className="font-mono text-2xl font-bold tracking-[0.18em] text-gold">{code}</div>
                <div className="mt-1 text-[10px] text-chalk-dim">
                  Enter this on the other device within 15 minutes. Single use.
                </div>
              </div>
            ) : (
              <button
                onClick={link}
                disabled={busy}
                className="mt-2 w-full rounded-full bg-grass px-4 py-2 text-sm font-semibold text-pitch-900 disabled:opacity-40"
              >
                Link another device
              </button>
            )}
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-chalk-dim">On the new device</div>
            <div className="mt-2 flex gap-2">
              <input
                value={enter}
                onChange={(e) => setEnter(e.target.value.toUpperCase().slice(0, 9))}
                placeholder="XXXX-XXXX"
                className="min-w-0 flex-1 rounded-lg bg-pitch-700 px-3 py-2 font-mono text-sm uppercase tracking-[0.15em] text-chalk outline-none ring-1 ring-pitch-600 focus:ring-grass/60"
              />
              <button
                onClick={claim}
                disabled={busy || enter.replace(/[^A-Z0-9]/g, "").length !== 8}
                className="shrink-0 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-pitch-900 disabled:opacity-40"
              >
                Claim
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-pitch-700/60 pt-3">
        <button onClick={downloadSave} className="rounded-full border border-pitch-600 bg-pitch-700 px-4 py-1.5 text-xs text-chalk-dim hover:text-chalk">
          ⬇ Download save file
        </button>
        <button onClick={() => fileRef.current?.click()} className="rounded-full border border-pitch-600 bg-pitch-700 px-4 py-1.5 text-xs text-chalk-dim hover:text-chalk">
          ⬆ Import save file
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
      </div>

      {msg && <p className={`mt-3 text-xs ${msg.ok ? "text-grass" : "text-rust"}`}>{msg.text}</p>}
    </section>
  );
}
