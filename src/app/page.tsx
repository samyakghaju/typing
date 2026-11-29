"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Footer, MacWindow, MenuBar } from "@/components/chrome";
import { ConfigBar, sessionLabel } from "@/components/config-bar";
import { useKeySound } from "@/hooks/use-key-sound";
import { usePrefs } from "@/hooks/use-prefs";
import { TypingTest } from "@/components/typing-test";
import { Results } from "@/components/results";
import { useTypingTest } from "@/hooks/use-typing-test";
import type { TestConfig } from "@/types/test";

const DEFAULT_CONFIG: TestConfig = { mode: "time", time: 45, words: 40, punctuation: false, numbers: false, customText: "" };

export default function Home() {
  const [config, setConfig] = useState<TestConfig>(DEFAULT_CONFIG);
  const [prefs, setPrefs] = usePrefs();
  const playKey = useKeySound(prefs.sound);
  const [focused, setFocused] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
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

  // global keyboard handling: esc = restart this text, tab = new text, enter = next test, ctrl+enter = end Flow
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const inOtherField = !!t && t !== inputRef.current && (t.tagName === "TEXTAREA" || t.tagName === "INPUT");
      if (inOtherField) return; // typing in the "Your text" box shouldn't touch the test
      if (e.key === "Tab") {
        e.preventDefault();
        restart();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        restart(true);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) finishZen();
        else if (result || !startedAt) restart();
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
  }, [result, startedAt, typeChar, backspace, restart, finishZen, focusInput, playKey]);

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

  // mouse movement brings the dimmed UI back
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

  const title = result ? "Results" : sessionLabel(config);

  return (
    <>
      <MenuBar
        sound={prefs.sound}
        theme={prefs.theme}
        onSound={() => setPrefs({ sound: !prefs.sound })}
        onTheme={(theme) => setPrefs({ theme })}
        onHome={() => restart()}
        dimmed={dimmed}
      />
      <div id="app" className="content-grid min-h-screen grid-rows-[1fr_auto] gap-y-8 pt-20 pb-8">
        <main className="flex flex-col justify-center">
          <MacWindow title={title} onClose={() => restart()}>
            {result ? (
              <Results result={result} previousWpm={previousWpm} onNext={() => restart()} onRepeat={() => restart(true)} />
            ) : (
              <div className="flex flex-col gap-6 px-4 pt-6 pb-6 sm:px-8">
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
                  showReadout={!!startedAt && (config.mode === "time" || !dimmed)}
                  onFocusRequest={focusInput}
                  inputRef={inputRef}
                  onMobileInput={onMobileInput}
                />
                <p className={`text-center font-mono text-xs tracking-[0.02em] text-text-3 transition-opacity duration-300 ease-out ${dimmed ? "opacity-40" : ""}`}>
                  esc restart · tab new text · enter next test{config.mode === "zen" ? " · ctrl+enter finish" : ""}
                </p>
              </div>
            )}
          </MacWindow>
        </main>
        <Footer dimmed={dimmed} onNewText={() => restart()} />
      </div>
    </>
  );
}
