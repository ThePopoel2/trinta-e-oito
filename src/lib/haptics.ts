import { soundEnabled } from "@/lib/sound";

/** Small vibration cues on mobile (Android; iOS ignores gracefully).
 * Tied to the sound toggle so one switch controls all feedback. */
export function buzz(pattern: number | number[]): void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  if (!soundEnabled()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* ignore */
  }
}
