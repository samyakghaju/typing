"use client";

import { useCallback, useEffect, useRef } from "react";

const CLIPS = Array.from({ length: 8 }, (_, i) => `/sounds/key${i + 1}.wav`);

/**
 * Low-latency keyboard click player.
 * Clips are cut from the uploaded "keyboard typing fast" recording; Web Audio
 * buffers let rapid keystrokes overlap without cutting each other off.
 */
export function useKeySound(enabled: boolean, volume = 0.6) {
  const ctxRef = useRef<AudioContext | null>(null);
  const buffers = useRef<AudioBuffer[]>([]);
  const lastIdx = useRef(-1);

  const ensure = useCallback(async () => {
    if (ctxRef.current) return ctxRef.current;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx({ latencyHint: "interactive" });
    ctxRef.current = ctx;
    buffers.current = (
      await Promise.all(
        CLIPS.map(async (url) => {
          try {
            const res = await fetch(url);
            return await ctx.decodeAudioData(await res.arrayBuffer());
          } catch {
            return null;
          }
        }),
      )
    ).filter((b): b is AudioBuffer => !!b);
    return ctx;
  }, []);

  // browsers only allow audio after a user gesture: warm up on first key/click
  useEffect(() => {
    if (!enabled) return;
    const warm = () => void ensure().then((c) => c?.resume());
    window.addEventListener("keydown", warm, { once: true });
    window.addEventListener("pointerdown", warm, { once: true });
    return () => {
      window.removeEventListener("keydown", warm);
      window.removeEventListener("pointerdown", warm);
    };
  }, [enabled, ensure]);

  return useCallback(
    (kind: "key" | "space" | "back" = "key") => {
      if (!enabled) return;
      const ctx = ctxRef.current;
      if (!ctx || !buffers.current.length) {
        void ensure();
        return;
      }
      if (ctx.state === "suspended") void ctx.resume();
      // random clip, never the same twice in a row
      let i = Math.floor(Math.random() * buffers.current.length);
      if (i === lastIdx.current) i = (i + 1) % buffers.current.length;
      lastIdx.current = i;
      const src = ctx.createBufferSource();
      src.buffer = buffers.current[i];
      // tiny pitch variation keeps it natural; space is deeper, backspace softer
      const base = kind === "space" ? 0.86 : kind === "back" ? 1.08 : 1;
      src.playbackRate.value = base * (0.96 + Math.random() * 0.08);
      const gain = ctx.createGain();
      gain.gain.value = volume * (kind === "back" ? 0.7 : 1) * (0.85 + Math.random() * 0.15);
      src.connect(gain).connect(ctx.destination);
      src.start();
    },
    [enabled, ensure, volume],
  );
}
