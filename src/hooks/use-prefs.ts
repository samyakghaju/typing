"use client";

import { useEffect, useState } from "react";

type Prefs = { sound: boolean; night: boolean };
const KEY = "samyaktypes:prefs";
const DEFAULTS: Prefs = { sound: true, night: false };

/** Sound + day/night preferences, remembered in this browser (best-effort). */
export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setPrefs({ ...DEFAULTS, ...JSON.parse(raw) });
      else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) setPrefs((p) => ({ ...p, night: true }));
    } catch {
      /* storage unavailable — keep defaults */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("night", prefs.night);
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
  }, [prefs, loaded]);

  return [prefs, (p: Partial<Prefs>) => setPrefs((cur) => ({ ...cur, ...p }))] as const;
}
