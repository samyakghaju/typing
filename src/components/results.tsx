"use client";

import { useEffect, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { sessionLabel } from "@/components/config-bar";
import type { TestResult } from "@/types/test";

function testLabel(r: TestResult) {
  const c = r.config;
  const base = sessionLabel(c);
  const extras = [c.punctuation && "punctuation", c.numbers && "numbers"].filter(Boolean).join(", ");
  return extras ? `${base}, ${extras}` : base;
}

/** Numbers settle toward their value (exponential ease-out, no bounce), unless motion is reduced. */
function useSettle(target: number, ms = 700) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      setV(target * (1 - Math.pow(1 - t, 3.5)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** "3 typos, 1 skipped" in plain words */
function mistakesText(r: TestResult) {
  const typos = r.incorrect + r.extra;
  const skipped = r.missed;
  if (typos === 0 && skipped === 0) return "None, clean run";
  return [typos > 0 && plural(typos, "typo", "typos"), skipped > 0 && `${skipped} skipped`].filter(Boolean).join(", ");
}

export function Results({
  result,
  previousWpm,
  onNext,
  onRepeat,
}: {
  result: TestResult;
  previousWpm: number | null;
  onNext: () => void;
  onRepeat: () => void;
}) {
  const wpm = Math.round(result.wpm);
  const shownWpm = Math.round(useSettle(wpm));
  const shownAcc = Math.round(useSettle(result.acc));
  const peak = Math.max(wpm, ...result.samples.map((x) => x.wpm));
  const delta = previousWpm === null ? null : wpm - previousWpm;
  const deltaText =
    delta === null ? "First test in this browser" : delta === 0 ? "Same as last test" : `${delta > 0 ? "+" : "−"}${Math.abs(delta)} vs last test`;

  return (
    <div id="result" className="fade grid gap-6 p-4 sm:p-8">
      <div className="grid gap-6 lg:grid-cols-[200px_1fr] lg:gap-8">
        {/* key figures */}
        <div className="flex gap-8 lg:flex-col lg:gap-6">
          <div>
            <div className="text-[13px] text-text-2">Speed</div>
            <div className="mt-2 flex items-baseline gap-2 font-mono leading-none font-medium text-accent tabular-nums" title={`${result.wpm.toFixed(2)} wpm`}>
              <span className="text-[64px] tracking-[-0.03em]">{shownWpm}</span>
              <span className="text-sm text-text-3">wpm</span>
            </div>
            <div className="mt-2 font-mono text-xs text-text-3 tabular-nums">{deltaText}</div>
          </div>
          <div>
            <div className="text-[13px] text-text-2">Accuracy</div>
            <div className="mt-2 font-mono text-[32px] leading-none font-medium tabular-nums" title={`${result.acc.toFixed(2)}%`}>
              {shownAcc}%
            </div>
          </div>
        </div>

        {/* moment 2: the chart */}
        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-[13px] text-text-2">Your pace</div>
            <div className="flex gap-4 font-mono text-xs text-text-3">
              <Legend swatch="h-0.5 w-3 bg-accent">speed</Legend>
              <Legend swatch="h-2 w-2 bg-negative">mistakes</Legend>
            </div>
          </div>
          <Chart result={result} />
        </div>
      </div>

      {/* one strip of secondary stats, hairline separated, natural widths */}
      <dl className="grid grid-cols-2 rounded-xl border border-hairline sm:grid-cols-[1.2fr_0.9fr_1fr_1.7fr_0.9fr]">
        <Stat label="Session" title={testLabel(result)}>
          <span className="block truncate font-sans text-[15px] leading-8">{testLabel(result)}</span>
        </Stat>
        <Stat label="Peak" title="Your fastest second">
          {peak}
          <span className="pl-1 font-sans text-xs font-normal text-text-3">wpm</span>
        </Stat>
        <Stat label="Steadiness" title="How even your speed was">
          {Math.round(result.steadiness)}%
        </Stat>
        <Stat label="Mistakes" title={mistakesText(result)}>
          <span className={`block truncate font-sans text-[15px] leading-8`}>{mistakesText(result)}</span>
        </Stat>
        <Stat label="Duration" title={`${result.time.toFixed(2)}s`}>
          {Math.round(result.time)}s
        </Stat>
      </dl>

      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={onNext}
          className="flex h-10 items-center gap-2 rounded-[10px] bg-accent px-5 text-sm font-medium text-accent-ink transition-[filter,transform] duration-150 ease-out hover:brightness-110 active:scale-[0.97]"
        >
          Next test
          <ArrowRight size={16} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          onClick={onRepeat}
          className="flex h-10 items-center gap-2 rounded-[10px] border border-hairline bg-raised px-5 text-sm font-medium text-text-1 transition-[filter,transform] duration-150 ease-out hover:brightness-[0.97] active:scale-[0.97]"
        >
          <RotateCcw size={16} strokeWidth={1.5} />
          Repeat
        </button>
      </div>
    </div>
  );
}

function Stat({ label, title, children }: { label: string; title?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 border-hairline p-4 max-sm:even:border-l max-sm:nth-[n+3]:border-t sm:not-first:border-l">
      <dt className="text-[13px] text-text-2">{label}</dt>
      <dd className="mt-1 font-mono text-[24px] leading-8 font-medium tabular-nums" title={title}>
        {children}
      </dd>
    </div>
  );
}

function Legend({ swatch, children }: { swatch: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`rounded-full ${swatch}`} />
      {children}
    </span>
  );
}

/** one speed line with a soft fill; small red dots mark seconds where you made mistakes */
function Chart({ result }: { result: TestResult }) {
  const [hover, setHover] = useState<number | null>(null);
  const data = result.samples.length ? result.samples : [{ second: 1, wpm: Math.round(result.wpm), raw: Math.round(result.raw), errors: 0 }];
  const W = 1000, H = 240, PL = 36, PR = 4, PT = 8, PB = 24;
  const maxY = Math.max(10, ...data.map((d) => d.wpm));
  const niceMax = Math.ceil(maxY / 20) * 20;
  const first = data[0].second, last = data[data.length - 1].second;
  const x = (s: number) => PL + (data.length === 1 ? (W - PL - PR) / 2 : ((s - first) / Math.max(1, last - first)) * (W - PL - PR));
  const y = (v: number) => PT + (1 - v / niceMax) * (H - PT - PB);
  const path = () => {
    const pts = data.map((d) => [x(d.second), y(d.wpm)]);
    let out = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const cx = (x0 + x1) / 2;
      out += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    }
    return out;
  };
  const area = `${path()} L${x(last)},${H - PB} L${x(first)},${H - PB} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * t));
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  return (
    <div className="relative h-60 w-full" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id="wpmArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <line key={t} x1={PL} x2={W - PR} y1={y(t)} y2={y(t)} stroke="var(--hairline)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        ))}
        <path d={area} fill="url(#wpmArea)" />
        <path d={path()} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {data.map((d, i) => (
          <rect key={i} x={x(d.second) - (W - PL - PR) / data.length / 2} y={0} width={(W - PL - PR) / data.length} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
        {hover !== null && (
          <line x1={x(data[hover].second)} x2={x(data[hover].second)} y1={PT} y2={H - PB} stroke="var(--text-3)" strokeOpacity={0.5} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      {/* mistakes: a dot on the line at each second that had any */}
      {data.map((d) =>
        d.errors > 0 ? (
          <span
            key={`e${d.second}`}
            className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-card bg-negative"
            style={{ left: pct(x(d.second), W), top: pct(y(d.wpm), H) }}
          />
        ) : null,
      )}
      {hover !== null && (
        <span
          className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-accent"
          style={{ left: pct(x(data[hover].second), W), top: pct(y(data[hover].wpm), H) }}
        />
      )}
      {ticks.map((t) => (
        <div key={t} className="absolute left-0 w-7 -translate-y-1/2 text-right font-mono text-[11px] text-text-3 tabular-nums" style={{ top: pct(y(t), H) }}>
          {t}
        </div>
      ))}
      {data.map((d, i) =>
        data.length <= 15 || i % Math.ceil(data.length / 12) === 0 ? (
          <div key={`x${i}`} className="absolute bottom-0 -translate-x-1/2 font-mono text-[11px] text-text-3 tabular-nums" style={{ left: pct(x(d.second), W) }}>
            {d.second}s
          </div>
        ) : null,
      )}
      {hover !== null && (
        <div
          className="fade pointer-events-none absolute top-0 z-10 grid min-w-28 gap-1 rounded-lg border border-hairline bg-card px-3 py-2 font-mono text-xs shadow-[var(--shadow-float)] tabular-nums"
          style={{ left: `min(calc(${pct(x(data[hover].second), W)} + 12px), calc(100% - 120px))` }}
        >
          <div className="text-text-3">{data[hover].second}s</div>
          <div className="flex justify-between gap-4"><span className="text-text-2">speed</span><span className="text-accent">{data[hover].wpm}</span></div>
          <div className="flex justify-between gap-4"><span className="text-text-2">mistakes</span><span className={data[hover].errors ? "text-negative" : undefined}>{data[hover].errors}</span></div>
        </div>
      )}
    </div>
  );
}
