"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Globe, MousePointerClick, RotateCcw } from "lucide-react";
import { CapsLockNotice } from "@/components/caps-lock-notice";
import { useCapsLock } from "@/hooks/use-caps-lock";
import type { TestConfig } from "@/types/test";

/**
 * Words area. Computed styles at 1440px: font-size 32px (2rem), word margin .25em .3em,
 * 3 visible lines (wrapper 153px), unfocused: opacity .25 + blur(4px), .25s transition.
 */
export function TypingTest({
  config,
  words,
  inputs,
  index,
  started,
  elapsed,
  lastKeyAt,
  focused,
  onFocusRequest,
  onRestart,
  inputRef,
  onMobileInput,
}: {
  config: TestConfig;
  words: string[];
  inputs: string[];
  index: number;
  started: boolean;
  elapsed: number;
  lastKeyAt: number;
  focused: boolean;
  onFocusRequest: () => void;
  onRestart: () => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  onMobileInput: (e: React.FormEvent<HTMLTextAreaElement>) => void;
}) {
  const caps = useCapsLock();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const [caret, setCaret] = useState({ left: 0, top: 0 });
  const [offset, setOffset] = useState(0);
  const [lineH, setLineH] = useState(51);
  const [, setTick] = useState(0);

  const zen = config.mode === "zen";
  const displayWords = zen ? inputs.map((w) => w) : words;

  // line scrolling + caret position
  useLayoutEffect(() => {
    const wordsEl = wordsRef.current;
    if (!wordsEl) return;
    const wordEls = wordsEl.querySelectorAll<HTMLElement>(".word");
    const active = wordEls[index];
    const first = wordEls[0];
    if (!first) {
      setCaret({ left: 4, top: 8 });
      return;
    }
    const cs = getComputedStyle(first);
    const lh = first.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
    setLineH(lh);
    if (!active) return;
    // keep active word on line 2 once it reaches line 3
    const rel = active.offsetTop - first.offsetTop;
    let newOffset = offset;
    if (rel - offset >= lh * 2) newOffset = rel - lh;
    if (rel < offset) newOffset = Math.max(0, rel - lh);
    if (newOffset !== offset) setOffset(newOffset);

    const letters = active.querySelectorAll<HTMLElement>(".letter");
    const typedLen = (inputs[index] ?? "").length;
    let left: number;
    if (typedLen < letters.length) left = active.offsetLeft + letters[typedLen].offsetLeft;
    else if (letters.length) {
      const last = letters[letters.length - 1];
      left = active.offsetLeft + last.offsetLeft + last.offsetWidth;
    } else left = active.offsetLeft;
    const fontPx = parseFloat(getComputedStyle(wordsEl).fontSize);
    // offsetTop already reflects the #words negative margin
    setCaret({ left: left - 1, top: active.offsetTop - fontPx * 0.1 });
  }, [index, inputs, words, offset, zen]);

  // reset scroll on new test
  useEffect(() => {
    if (!started) setOffset(0);
  }, [started, words]);

  // re-measure on resize
  useEffect(() => {
    const onResize = () => setTick((t) => t + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // caret stops flashing while typing, resumes 500ms after the last key
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!lastKeyAt) return;
    setTyping(true);
    const id = window.setTimeout(() => setTyping(false), 500);
    return () => window.clearTimeout(id);
  }, [lastKeyAt]);
  const idle = !started || !typing;

  let live: string | null = null;
  if (started) {
    if (config.mode === "time") live = String(Math.max(0, Math.ceil(config.time - elapsed)));
    else if (zen) live = String(index);
    else live = `${index}/${words.length}`;
  }

  return (
    <div id="typingTest" className="relative flex flex-col text-[24px] leading-[1.25] sm:text-[28px] lg:text-[32px]">
      {/* language / live counter row — same slot, swaps on start */}
      <div className="relative flex h-9 items-center justify-center">
        {caps && <CapsLockNotice className="absolute left-1/2 -translate-x-1/2" />}
        <div className={`flex justify-center transition-opacity duration-300 ease-out ${started || caps ? "pointer-events-none opacity-0" : ""}`}>
          <span className="flex h-8 items-center gap-2 px-3 text-[13px] text-text-2">
            <Globe size={16} strokeWidth={1.5} className="text-text-3" />
            English
          </span>
        </div>
        {live !== null && (
          <div className="fade absolute bottom-0 left-[0.3em] font-mono text-[20px] leading-6 font-medium text-accent tabular-nums">{live}</div>
        )}
      </div>

      <div
        ref={wrapperRef}
        className="relative overflow-hidden"
        style={{ height: lineH * 3 }}
        onClick={onFocusRequest}
      >
        <textarea
          ref={inputRef}
          aria-label="typing input"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          onInput={onMobileInput}
          className="pointer-events-none absolute top-0 left-0 -z-10 h-[1em] w-0 resize-none opacity-0 outline-none"
        />
        {!focused && (
          <div className="fade pointer-events-none absolute inset-0 z-50 flex items-center justify-center">
            <span className="flex h-10 items-center gap-2 rounded-[10px] border border-hairline bg-card px-4 text-[13px] text-text-1 shadow-[var(--shadow-float)]">
              <MousePointerClick size={16} strokeWidth={1.5} className="text-text-3" />
              Click or press any key to focus
            </span>
          </div>
        )}
        <div className="relative">
          <div
            id="caret"
            className={idle ? "flashing" : ""}
            style={{ transform: `translate(${caret.left}px, ${caret.top}px)`, opacity: focused ? undefined : 0 }}
          />
          <div
            id="words"
            ref={wordsRef}
            className={focused ? "" : "blurred"}
            style={{ marginTop: -offset }}
          >
            {displayWords.map((w, i) => {
              const typed = inputs[i] ?? "";
              const isTyped = i < index;
              const target = zen ? typed : w;
              const error = isTyped && typed !== target;
              const len = Math.max(target.length, typed.length);
              return (
                <div key={i} className={`word${error ? " error" : ""}`}>
                  {Array.from({ length: len }, (_, j) => {
                    const t = typed[j];
                    const expected = target[j];
                    let cls = "letter";
                    let ch = expected;
                    if (zen) cls += " correct";
                    else if (t !== undefined) {
                      if (expected === undefined) {
                        cls += " incorrect extra";
                        ch = t;
                      } else cls += t === expected ? " correct" : " incorrect";
                    }
                    return (
                      <span key={j} className={cls}>
                        {ch}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <button
        type="button"
        aria-label="Restart test"
        title="Restart test"
        onClick={onRestart}
        className="mx-auto mt-6 flex h-9 items-center gap-2 rounded-lg border border-b-2 border-[var(--keycap-edge)] bg-card px-3 text-[13px] text-text-2 transition-[color,background-color,transform] duration-150 ease-out hover:bg-raised hover:text-text-1 active:translate-y-px"
      >
        <RotateCcw size={16} strokeWidth={1.5} />
        <span className="font-mono text-[11px] text-text-3">esc</span>
      </button>
    </div>
  );
}
