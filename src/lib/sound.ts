/** Tiny synthesized sound effects (no assets). Muted via the header toggle. */
const KEY = "t38.sound";
let ctx: AudioContext | null = null;

export function soundEnabled(): boolean {
  return typeof window !== "undefined" && localStorage.getItem(KEY) !== "off";
}
export function setSoundEnabled(on: boolean): void {
  if (typeof window === "undefined") return;
  if (on) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, "off");
}

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, t0: number, dur: number, type: OscillatorType = "sine", gain = 0.1): void {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const at = c.currentTime + t0;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + dur + 0.05);
}

export function playRoll(): void {
  if (!soundEnabled()) return;
  tone(380, 0, 0.06, "triangle", 0.07);
  tone(520, 0.07, 0.06, "triangle", 0.07);
}

export function playGoal(yours: boolean): void {
  if (!soundEnabled()) return;
  if (yours) {
    tone(523, 0, 0.09, "square", 0.08);
    tone(659, 0.09, 0.09, "square", 0.08);
    tone(784, 0.18, 0.22, "square", 0.1);
  } else {
    tone(196, 0, 0.22, "sawtooth", 0.07);
    tone(147, 0.1, 0.28, "sawtooth", 0.06);
  }
}

/** Full-time whistle; with a result, follows up with a matching flourish. */
export function playWhistle(result?: "win" | "draw" | "loss"): void {
  if (!soundEnabled()) return;
  tone(2200, 0, 0.1, "square", 0.04);
  tone(2200, 0.15, 0.28, "square", 0.04);
  if (result === "win") {
    [523, 659, 784].forEach((f, i) => tone(f, 0.5 + i * 0.09, 0.16, "triangle", 0.08));
  } else if (result === "loss") {
    tone(196, 0.5, 0.2, "sawtooth", 0.05);
    tone(147, 0.62, 0.26, "sawtooth", 0.045);
  }
}

export function playFanfare(): void {
  if (!soundEnabled()) return;
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.26, "triangle", 0.09));
}
