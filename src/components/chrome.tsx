"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Monitor, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import type { Theme } from "@/hooks/use-prefs";

export const BRAND = "samyaktypes";

/** Flat mark: a single keycap, one solid colour */
export function Mark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden className="text-text-1">
      <rect x="1" y="1.5" width="14" height="13" rx="3.5" fill="currentColor" />
      <rect x="3.5" y="3.5" width="9" height="7" rx="2" fill="var(--card)" />
      <rect x="5.5" y="8" width="5" height="1.25" rx="0.6" fill="currentColor" />
    </svg>
  );
}

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return null;
  return (
    <span className="font-mono text-xs text-text-2 tabular-nums">
      {now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}
      <span className="px-2 text-text-3">·</span>
      {now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
    </span>
  );
}

const barBtn =
  "flex h-6 w-8 items-center justify-center rounded-md text-text-2 transition-colors duration-150 ease-out hover:bg-raised hover:text-text-1 active:scale-[0.97]";

/** macOS-style menu bar: name on the left, the controls that work on the right */
export function MenuBar({
  sound,
  theme,
  onSound,
  onTheme,
  onHome,
  dimmed,
  active = "type",
}: {
  active?: "type" | "race";
  sound: boolean;
  theme: Theme;
  onSound: () => void;
  onTheme: (t: Theme) => void;
  onHome: () => void;
  dimmed: boolean;
}) {
  return (
    <div
      className={`fixed top-0 left-0 z-50 flex h-8 w-full items-center gap-1 border-b border-hairline bg-card px-3 transition-opacity duration-300 ease-out sm:px-4 ${dimmed ? "opacity-40" : ""}`}
    >
      <button type="button" onClick={onHome} className="flex h-6 items-center gap-2 rounded-md px-2 text-[13px] font-semibold transition-colors duration-150 ease-out hover:bg-raised">
        <Mark size={14} />
        {BRAND}
      </button>
      <nav className="ml-2 flex items-center gap-0.5 text-[13px]">
        {(["type", "race"] as const).map((k) => (
          <Link
            key={k}
            href={k === "type" ? "/" : "/race"}
            className={`rounded-md px-2.5 py-0.5 capitalize transition-colors duration-150 ease-out hover:bg-raised ${active === k ? "bg-raised font-semibold text-text-1" : "text-text-2"}`}
          >
            {k}
          </Link>
        ))}
      </nav>
      <div className="grow" />
      <button type="button" onClick={onSound} className={barBtn} aria-label={sound ? "Mute key sounds" : "Turn on key sounds"} title={sound ? "Mute key sounds" : "Turn on key sounds"}>
        {sound ? <Volume2 size={16} strokeWidth={1.5} /> : <VolumeX size={16} strokeWidth={1.5} />}
      </button>
      <div role="radiogroup" aria-label="Theme" className="flex h-6 items-center gap-0.5 rounded-lg bg-raised p-0.5">
        {(
          [
            ["light", Sun, "Light"],
            ["system", Monitor, "Match my device"],
            ["dark", Moon, "Dark"],
          ] as const
        ).map(([value, Icon, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={theme === value}
            aria-label={label}
            title={label}
            onClick={() => onTheme(value)}
            className={`flex h-5 w-7 items-center justify-center rounded-md transition-[background-color,color,box-shadow] duration-150 ease-out ${
              theme === value ? "bg-card text-text-1 shadow-[0_1px_2px_rgba(0,0,0,0.18)]" : "text-text-3 hover:text-text-1"
            }`}
          >
            <Icon size={14} strokeWidth={1.75} />
          </button>
        ))}
      </div>
      <span className="pl-2">
        <Clock />
      </span>
    </div>
  );
}

/** macOS window: solid surface, hairline border, traffic lights */
export function MacWindow({ title, children, onClose }: { title: string; children: React.ReactNode; onClose?: () => void }) {
  return (
    <section className="enter overflow-hidden rounded-2xl border border-hairline bg-card shadow-[var(--shadow-float)]">
      <div className="relative flex h-11 items-center border-b border-hairline px-4">
        <div className="group flex gap-2">
          <button type="button" aria-label="Restart test" title="Restart test" onClick={onClose} className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 text-center text-[13px] font-medium text-text-2">{title}</div>
      </div>
      {children}
    </section>
  );
}

/** Footer: shortcuts on keycaps, then the one real link */
export function Footer({ dimmed, race = false }: { dimmed: boolean; race?: boolean }) {
  return (
    <footer
      className={`flex flex-wrap items-center justify-between gap-x-8 gap-y-4 text-xs text-text-3 transition-opacity duration-300 ease-out ${dimmed ? "pointer-events-none opacity-0" : ""}`}
    >
      {race ? (
        <div className="hidden items-center gap-2 sm:flex">
          <span className="keycap">ctrl</span>
          <span className="keycap">backspace</span>
          Delete a word
        </div>
      ) : (
      <div className="hidden flex-wrap items-center gap-x-6 gap-y-2 sm:flex">
        <span className="flex items-center gap-2">
          <span className="keycap">tab</span>
          <span className="keycap">enter</span>
          Restart
        </span>
        <span className="flex items-center gap-2">
          <span className="keycap">esc</span>
          Restart
        </span>
        <span className="flex items-center gap-2">
          <span className="keycap">shift</span>
          <span className="keycap">enter</span>
          Finish zen
        </span>
      </div>
      )}
      <div className="flex items-center gap-4">
        <a
          href="https://github.com/monkeytypegame/monkeytype"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 rounded-md text-text-3 transition-colors duration-150 ease-out hover:text-text-1"
        >
          Inspired by Monkeytype
          <ArrowUpRight size={14} strokeWidth={1.5} />
        </a>
        <span className="font-mono">v1.1</span>
      </div>
    </footer>
  );
}
