"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { AtSign, Clock, Hash, Leaf, Quote, SlidersHorizontal, Type, type LucideIcon } from "lucide-react";
import type { Mode, TestConfig } from "@/types/test";

const MODES: { id: Mode; label: string; icon: LucideIcon }[] = [
  { id: "time", label: "Time", icon: Clock },
  { id: "words", label: "Words", icon: Type },
  { id: "quote", label: "Quote", icon: Quote },
  { id: "zen", label: "Zen", icon: Leaf },
  { id: "custom", label: "Custom", icon: SlidersHorizontal },
];
const TIMES = [15, 30, 60, 120];
const WORDS = [10, 25, 50, 100];

/** Segmented control: 36px tall, 10px outer radius, 2px inset → 8px inner radius */
function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  render,
  label,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  render?: (v: T) => React.ReactNode;
  label: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);
  const idx = options.indexOf(value);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[idx];
      if (el) setThumb({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [idx, options]);

  return (
    <div role="radiogroup" aria-label={label} className="relative inline-flex h-9 rounded-[10px] bg-raised p-0.5">
      {thumb && (
        <span
          className="absolute top-0.5 bottom-0.5 left-0 rounded-lg border border-hairline bg-card shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-transform duration-200 ease-out"
          style={{ width: thumb.w, transform: `translateX(${thumb.x}px)` }}
        />
      )}
      {options.map((o, i) => (
        <button
          key={String(o)}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={o === value}
          onClick={() => onChange(o)}
          className={`relative flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 ease-out ${
            o === value ? "text-text-1" : "text-text-2 hover:text-text-1"
          }`}
        >
          {render ? render(o) : o}
        </button>
      ))}
    </div>
  );
}

function Switch({ on, onChange, label, icon: Icon }: { on: boolean; onChange: () => void; label: string; icon: LucideIcon }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onChange}
      className="flex h-9 items-center gap-2 rounded-lg px-2 text-[13px] text-text-2 transition-colors duration-150 ease-out hover:text-text-1"
    >
      <Icon size={16} strokeWidth={1.5} className="text-text-3" />
      {label}
      <span className={`relative h-5 w-8 rounded-full transition-colors duration-150 ease-out ${on ? "bg-text-1" : "bg-raised"}`}>
        <span
          className="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-card shadow-[0_1px_2px_rgba(0,0,0,0.15)] transition-transform duration-150 ease-out"
          style={{ transform: on ? "translateX(12px)" : "none" }}
        />
      </span>
    </button>
  );
}

export function ConfigBar({
  config,
  onChange,
  dimmed,
}: {
  config: TestConfig;
  onChange: (c: Partial<TestConfig>) => void;
  dimmed: boolean;
}) {
  const showToggles = config.mode === "time" || config.mode === "words";
  return (
    <div className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-3 transition-opacity duration-300 ease-out ${dimmed ? "pointer-events-none opacity-0" : ""}`}>
      <Segmented
        label="Mode"
        options={MODES.map((m) => m.id)}
        value={config.mode}
        onChange={(mode) => onChange({ mode })}
        render={(id) => {
          const m = MODES.find((x) => x.id === id)!;
          return (
            <>
              <m.icon size={16} strokeWidth={1.5} />
              <span className="hidden sm:inline">{m.label}</span>
            </>
          );
        }}
      />
      {config.mode === "time" && (
        <Segmented label="Seconds" options={TIMES} value={config.time} onChange={(time) => onChange({ time })} render={(v) => <span className="font-mono tabular-nums">{v}s</span>} />
      )}
      {config.mode === "words" && (
        <Segmented label="Word count" options={WORDS} value={config.words} onChange={(words) => onChange({ words })} render={(v) => <span className="font-mono tabular-nums">{v}</span>} />
      )}
      {showToggles && (
        <div className="flex items-center gap-1">
          <Switch on={config.punctuation} onChange={() => onChange({ punctuation: !config.punctuation })} label="Punctuation" icon={AtSign} />
          <Switch on={config.numbers} onChange={() => onChange({ numbers: !config.numbers })} label="Numbers" icon={Hash} />
        </div>
      )}
    </div>
  );
}
