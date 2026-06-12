"use client";
import { useEffect } from "react";

/** Registers the service worker (instant database loads, offline play). */
export function SWRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* private mode or unsupported: the site works fine without it */
    });
  }, []);
  return null;
}
