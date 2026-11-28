"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Footer, MacWindow, MenuBar } from "@/components/chrome";
import { ConfigBar } from "@/components/config-bar";
import { useKeySound } from "@/hooks/use-key-sound";
import { usePrefs } from "@/hooks/use-prefs";
import { TypingTest } from "@/components/typing-test";
import { Results } from "@/components/results";
import { useTypingTest } from "@/hooks/use-typing-test";
import type { TestConfig } from "@/types/test";

const DEFAULT_CONFIG: TestConfig = { mode: "time", time: 30, words: 25, punctuation: false, numbers: false };

export default function Home() {
  const [config, setConfig] = useState<TestConfig>(DEFAULT_CONFIG);
  const [prefs, setPrefs] = usePrefs();
  const playKey = useKeySound(prefs.sound);
  const [focused, setFocused] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const tabPressed = useRef(false);
  const test = useTypingTest(config);
  const { result, startedAt, typeChar, backspace, reset, finishZen } = test;

  const typing = !!startedAt && !result;

  const focusInput = useCallback(() => {
    inputRef.current?.focus({ preventScroll: true });
    setFocused(true);
  }, []);

  const restart = useCallback(
    (keep = false) => {
      reset(keep);
      window.setTimeout(focusInput, 0);
    },
    [reset, focusInput],
  );

  // global keyboard handling (mirrors monkeytype shortcuts)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        e.preventDefault();
        tabPressed.current = true;
        window.setTimeout(() => (tabPressed.current = false), 1000);
        return;
      }
      if (e.key === "Enter" && tabPressed.current) {
        e.preventDefault();
        tabPressed.current = false;
        restart();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        restart();
        return;
      }
      if (e.key === "Enter" && e.shiftKey) {
        e.preventDefault();
        finishZen();
        return;
      }
      if (result) return;
      if (e.ctrlKey || e.metaKey || e.altKey) {
        if (e.key === "Backspace") {
          e.preventDefault();
          playKey("back");
          backspace(true);
        }
        return;
      }
      if (document.activeElement !== inputRef.current) focusInput();
      if (e.key === "Backspace") {
        e.preventDefault();
        if (!e.repeat) playKey("back");
        backspace(false);
      } else if (e.key.length === 1) {
        e.preventDefault();
        if (!e.repeat) playKey(e.key === " " ? "space" : "key");
        typeChar(e.key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result, typeChar, backspace, restart, finishZen, focusInput, playKey]);

  // track focus of the hidden input (blur => "Click here or press any key to focus")
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const onBlur = () => setFocused(false);
    const onFocus = () => setFocused(true);
    el.addEventListener("blur", onBlur);
    el.addEventListener("focus", onFocus);
    el.focus({ preventScroll: true });
    return () => {
      el.removeEventListener("blur", onBlur);
      el.removeEventListener("focus", onFocus);
    };
  }, [result]);

  // mobile virtual keyboards fire input events rather than usable keydowns
  const onMobileInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const data = (e.nativeEvent as InputEvent).data;
    if (data) for (const ch of data) {
      playKey(ch === " " ? "space" : "key");
      typeChar(ch);
    }
    e.currentTarget.value = "";
  };

  // mouse movement brings the dimmed UI back, like monkeytype
  const [mouseMoved, setMouseMoved] = useState(false);
  useEffect(() => {
    if (!typing) return;
    setMouseMoved(false);
    const onMove = () => setMouseMoved(true);
    window.addEventListener("mousemove", onMove, { once: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [typing, test.lastKeyAt]);
  const dimmed = typing && !mouseMoved;

  // compare each result with the previous test in this browser
  const [previousWpm, setPreviousWpm] = useState<number | null>(null);
  useEffect(() => {
    if (!result) return;
    const KEY = "samyaktypes:lastWpm";
    try {
      const raw = localStorage.getItem(KEY);
      setPreviousWpm(raw === null ? null : Number(raw));
      localStorage.setItem(KEY, String(Math.round(result.wpm)));
    } catch {
      setPreviousWpm(null);
    }
  }, [result]);

  const title = result
    ? "Results"
    : config.mode === "time"
      ? `${config.time} seconds`
      : config.mode === "words"
        ? `${config.words} words`
        : config.mode === "zen"
          ? "Zen"
          : config.mode === "quote"
            ? "Quote"
            : "Custom";

  return (
    <>
      <MenuBar
        sound={prefs.sound}
        night={prefs.night}
        onSound={() => setPrefs({ sound: !prefs.sound })}
        onNight={() => setPrefs({ night: !prefs.night })}
        onHome={() => restart()}
        dimmed={dimmed}
      />
      <div id="app" className="content-grid min-h-screen grid-rows-[1fr_auto] gap-y-8 pt-20 pb-8">
        <main className="flex flex-col justify-center">
          <MacWindow title={title} onClose={() => restart()}>
            {result ? (
              <Results result={result} previousWpm={previousWpm} onNext={() => restart()} onRepeat={() => restart(true)} />
            ) : (
              <div className="flex flex-col gap-8 px-4 pt-6 pb-8 sm:px-8">
                <ConfigBar config={config} onChange={(c) => setConfig((p) => ({ ...p, ...c }))} dimmed={dimmed} />
                <TypingTest
                  config={config}
                  words={test.words}
                  inputs={test.inputs}
                  index={test.index}
                  started={!!startedAt}
                  elapsed={test.elapsed}
                  lastKeyAt={test.lastKeyAt}
                  focused={focused}
                  onFocusRequest={focusInput}
                  onRestart={() => restart()}
                  inputRef={inputRef}
                  onMobileInput={onMobileInput}
                />
              </div>
            )}
          </MacWindow>
        </main>
        <Footer dimmed={dimmed} />
      </div>
    </>
  );
}
