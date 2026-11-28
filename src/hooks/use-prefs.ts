"use client";

import { useEffect, useState } from "react";

export type Theme = "light" | "system" | "dark";
type Prefs = { sound: boolean; theme: Theme };
const KEY = "samyaktypes:prefs";
const DEFAULTS: Prefs = { sound: true, theme: "system" };

/** Sound + theme preferences, remembered in this browser (best-effort). */
export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        // older versions stored a plain night on/off flag
        const theme: Theme =
          saved.theme === "light" || saved.theme === "dark" || saved.theme === "system"
            ? saved.theme
            : typeof saved.night === "boolean"
              ? saved.night
                ? "dark"
                : "light"
              : "system";
        setPrefs({ sound: saved.sound ?? true, theme });
      }
    } catch {
      /* storage unavailable — keep defaults */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = prefs.theme === "dark" || (prefs.theme === "system" && !!mq?.matches);
      document.documentElement.classList.toggle("night", dark);
    };
    apply();
    // while on "system", follow the device when it flips at sunset
    if (prefs.theme === "system") mq?.addEventListener("change", apply);
    if (loaded) {
      try {
        localStorage.setItem(KEY, JSON.stringify(prefs));
      } catch {
        /* ignore */
      }
    }
    return () => mq?.removeEventListener("change", apply);
  }, [prefs, loaded]);

  return [prefs, (p: Partial<Prefs>) => setPrefs((cur) => ({ ...cur, ...p }))] as const;
}
