"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Keyboard } from "lucide-react";
import { CapsLockNotice } from "@/components/caps-lock-notice";
import { useCapsLock } from "@/hooks/use-caps-lock";
import type { TestConfig } from "@/types/test";

/** The text: three visible lines, a soft block marks the current letter, a thin bar shows progress. */
export function TypingTest({
  config,
  words,
  inputs,
  index,
  started,
  elapsed,
  lastKeyAt,
  focused,
  showReadout,
  onFocusRequest,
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
  showReadout: boolean;
  onFocusRequest: () => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  onMobileInput: (e: React.FormEvent<HTMLTextAreaElement>) => void;
}) {
  const caps = useCapsLock();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const [caret, setCaret] = useState({ left: 0, top: 0, width: 0 });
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
      setCaret({ left: 4, top: 8, width: 0 });
      return;
    }
    const cs = getComputedStyle(first);
    const lh = first.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
    setLineH(lh);
    if (!active) return;
    // the moment you reach the second line, the page rolls up so the next lines are always in view
    const rel = active.offsetTop - first.offsetTop;
    let newOffset = offset;
    if (rel - offset >= lh * 0.9) newOffset = rel;
    if (rel < offset) newOffset = Math.max(0, rel);
    if (newOffset !== offset) setOffset(newOffset);

    const letters = active.querySelectorAll<HTMLElement>(".letter");
    const typedLen = (inputs[index] ?? "").length;
    let left: number;
    let width: number;
    const fontPx = parseFloat(getComputedStyle(wordsEl).fontSize);
    if (typedLen < letters.length) {
      left = active.offsetLeft + letters[typedLen].offsetLeft;
      width = letters[typedLen].offsetWidth;
    } else if (letters.length) {
      const last = letters[letters.length - 1];
      left = active.offsetLeft + last.offsetLeft + last.offsetWidth;
      width = fontPx * 0.6; // block waiting at the end of the word
    } else {
      left = active.offsetLeft;
      width = fontPx * 0.6;
    }
    // offsetTop already reflects the #words negative margin
    setCaret({ left, top: active.offsetTop - fontPx * 0.1, width });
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

  // No bar, no ticking number while you type: pressure makes people tense and slower.
  // A small, quiet readout appears only if you move the mouse and want to look.
  let label = "";
  if (started) {
    if (config.mode === "time") label = `${Math.max(0, Math.ceil(config.time - elapsed))}s left`;
    else if (zen) label = `${index} ${index === 1 ? "word" : "words"}`;
    else label = `${index} of ${words.length} words`;
  }

  return (
    <div id="typingTest" className="relative flex flex-col text-[24px] leading-[1.25] sm:text-[28px] lg:text-[32px]">
      {/* quiet slot: only the Caps Lock reminder lives here, so nothing jumps */}
      <div className="relative flex h-9 items-center justify-center">{caps && <CapsLockNotice />}</div>

      <div
        ref={wrapperRef}
        className="relative overflow-hidden"
        style={{
          height: lineH * 3,
          WebkitMaskImage: "linear-gradient(to bottom, #000 55%, rgba(0,0,0,0.35) 100%)",
          maskImage: "linear-gradient(to bottom, #000 55%, rgba(0,0,0,0.35) 100%)",
        }}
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
          <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center">
            <span className="materialize glass flex h-10 items-center gap-2 rounded-[10px] border border-hairline px-4 text-[13px] text-text-1 shadow-[var(--shadow-float)]">
              <Keyboard size={16} strokeWidth={1.5} className="text-text-3" />
              Press any key to start
            </span>
          </div>
        )}
        <div className="relative">
          <div
            id="caret"
            className={idle ? "flashing" : ""}
            style={{ transform: `translate(${caret.left}px, ${caret.top}px)`, width: caret.width, opacity: focused ? undefined : 0 }}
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

      <div className={`mt-4 h-5 text-center font-mono text-xs tracking-[0.02em] text-text-3 transition-opacity duration-500 ease-out ${showReadout ? "opacity-70" : "opacity-0"}`} aria-hidden>
        {label}
      </div>
    </div>
  );
}
