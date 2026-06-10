"use client";
import { useEffect, useState, DependencyList } from "react";

/**
 * Read a client-only value (e.g. localStorage) after mount. Renders `fallback`
 * on the server and first client render to avoid hydration mismatch, then swaps
 * in the real value. Centralises the (intentional) set-state-in-effect pattern.
 */
export function useClientValue<T>(getter: () => T, fallback: T, deps: DependencyList = []): T {
  const [value, setValue] = useState<T>(fallback);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(getter());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}
