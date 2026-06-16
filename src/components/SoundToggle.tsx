"use client";
import { useState } from "react";
import { soundEnabled, setSoundEnabled } from "@/lib/sound";
import { useClientValue } from "@/state/useClientValue";

export function SoundToggle() {
  const [tick, setTick] = useState(0);
  const on = useClientValue(soundEnabled, true, [tick]);
  return (
    <button
      onClick={() => {
        setSoundEnabled(!on);
        setTick((t) => t + 1);
      }}
      aria-label={on ? "Mute sounds" : "Unmute sounds"}
      title={on ? "Sound on" : "Sound off"}
      className="grid h-10 w-10 place-items-center rounded-full text-chalk-dim transition-colors hover:text-chalk"
    >
      {on ? "🔊" : "🔇"}
    </button>
  );
}
