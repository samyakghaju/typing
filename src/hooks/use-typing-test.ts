"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { generateWords, QUOTES } from "@/lib/words";
import type { TestConfig, TestResult, WpmSample } from "@/types/test";

const INITIAL_WORDS = 100; // time/zen modes extend as needed

function buildWords(config: TestConfig): string[] {
  const opts = { punctuation: config.punctuation, numbers: config.numbers };
  switch (config.mode) {
    case "words":
      return generateWords(config.words, opts);
    case "custom": {
      const own = config.customText.trim().split(/\s+/).filter(Boolean);
      return own.length ? own : generateWords(25, opts);
    }
    case "quote":
      return QUOTES[Math.floor(Math.random() * QUOTES.length)].split(" ");
    case "zen":
      return [];
    default:
      return generateWords(INITIAL_WORDS, opts);
  }
}

/** steadiness: 100 when every second is equally fast, falling as speed swings more */
function steadinessScore(cov: number) {
  return Math.max(0, Math.min(100, 100 * (1 - cov)));
}

function stdDev(arr: number[]) {
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return Math.sqrt(arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length);
}

export function useTypingTest(config: TestConfig) {
  const [words, setWords] = useState<string[]>(() => []);
  const [inputs, setInputs] = useState<string[]>([""]);
  const [index, setIndex] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<TestResult | null>(null);
  const [lastKeyAt, setLastKeyAt] = useState(0);

  // mutable counters (don't need re-render)
  const keys = useRef({ correct: 0, incorrect: 0 });
  const secondKeys = useRef({ chars: 0, errors: 0 });
  const samples = useRef<WpmSample[]>([]);
  const state = useRef({ words, inputs, index, startedAt, result });
  state.current = { words, inputs, index, startedAt, result };

  const reset = useCallback((keepWords = false) => {
    if (!keepWords || config.mode === "zen") setWords(buildWords(config));
    setInputs([""]);
    setIndex(0);
    setStartedAt(null);
    setElapsed(0);
    setResult(null);
    keys.current = { correct: 0, incorrect: 0 };
    secondKeys.current = { chars: 0, errors: 0 };
    samples.current = [];
  }, [config]);

  // regenerate whenever config changes
  useEffect(() => {
    reset(false);
  }, [reset]);

  /** correct characters in fully-correct committed words (+1 space each) — the basis for wpm */
  const countCorrectChars = useCallback((ws: string[], ins: string[], upto: number) => {
    let c = 0;
    for (let i = 0; i < upto; i++) {
      const target = config.mode === "zen" ? ins[i] : ws[i];
      if (ins[i] === target) c += target.length + 1;
    }
    return c;
  }, [config.mode]);

  const finish = useCallback(
    (finalInputs: string[], finalIndex: number) => {
      const s = state.current;
      if (!s.startedAt || s.result) return;
      const secs = Math.max((performance.now() - s.startedAt) / 1000, 0.5);
      const ws = s.words;
      const committed = finalIndex; // words before index are committed; current word counts if non-empty
      const total = finalInputs[finalIndex] ? committed + 1 : committed;

      let correct = 0, incorrect = 0, extra = 0, missed = 0, allChars = 0;
      for (let i = 0; i < total; i++) {
        const typed = finalInputs[i] ?? "";
        const target = config.mode === "zen" ? typed : ws[i] ?? "";
        allChars += typed.length + (i < total - 1 ? 1 : 0);
        for (let j = 0; j < Math.max(typed.length, target.length); j++) {
          if (j >= typed.length) {
            if (i < total - 1) missed++;
          } else if (j >= target.length) extra++;
          else if (typed[j] === target[j]) correct++;
          else incorrect++;
        }
      }
      const lastOk = total > 0 && (config.mode === "zen" || finalInputs[total - 1] === ws[total - 1]);
      const correctChars = countCorrectChars(ws, finalInputs, total) - (lastOk ? 1 : 0);
      const wpm = Math.max(0, (correctChars / 5) * (60 / secs));
      const raw = (allChars / 5) * (60 / secs);
      const k = keys.current;
      const acc = k.correct + k.incorrect === 0 ? 100 : (k.correct / (k.correct + k.incorrect)) * 100;

      // push trailing partial second
      const smp = [...samples.current];
      const sec = Math.ceil(secs);
      const lastSec = smp.length ? smp[smp.length - 1].second : 0;
      const frac = secs - lastSec;
      // only keep the trailing partial second if it's long enough to be meaningful
      if (!smp.length || (lastSec < sec && frac >= 0.5)) {
        smp.push({
          second: sec,
          wpm: Math.round(wpm),
          raw: Math.round((secondKeys.current.chars / 5) * (60 / Math.max(frac, 0.5))),
          errors: secondKeys.current.errors,
        });
      }
      const raws = smp.map((x) => x.raw);
      const mean = raws.reduce((a, b) => a + b, 0) / (raws.length || 1);
      const steadiness = raws.length > 1 && mean > 0 ? steadinessScore(stdDev(raws) / mean) : 100;

      setResult({
        wpm, raw, acc, steadiness, correct, incorrect, extra, missed,
        time: config.mode === "time" ? config.time : secs,
        samples: smp,
        config,
      });
    },
    [config, countCorrectChars],
  );

  // timer: per-second sampling + time-mode end
  useEffect(() => {
    if (!startedAt || result) return;
    const id = window.setInterval(() => {
      const secs = (performance.now() - startedAt) / 1000;
      const whole = Math.floor(secs);
      setElapsed(secs);
      if (whole > samples.current.length) {
        const s = state.current;
        const cc = countCorrectChars(s.words, s.inputs, s.index);
        samples.current.push({
          second: whole,
          wpm: Math.round((cc / 5) * (60 / whole)),
          raw: Math.round((secondKeys.current.chars / 5) * 60),
          errors: secondKeys.current.errors,
        });
        secondKeys.current = { chars: 0, errors: 0 };
      }
      if (config.mode === "time" && secs >= config.time) {
        finish(state.current.inputs, state.current.index);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [startedAt, result, config, finish, countCorrectChars]);

  const typeChar = useCallback(
    (ch: string) => {
      const s = state.current;
      if (s.result) return;
      if (!s.startedAt) setStartedAt(performance.now());
      setLastKeyAt(performance.now());
      const cur = s.inputs[s.index] ?? "";
      const target = config.mode === "zen" ? null : s.words[s.index] ?? "";

      if (ch === " ") {
        if (cur === "") return; // ignore leading spaces
        const ok = target === null || cur === target;
        if (ok) keys.current.correct++; else { keys.current.incorrect++; secondKeys.current.errors++; }
        secondKeys.current.chars++;
        const nextIndex = s.index + 1;
        const nextInputs = [...s.inputs];
        nextInputs[nextIndex] = "";
        // words mode: space on last word ends test
        if (target !== null && nextIndex >= s.words.length) {
          finish(nextInputs, s.index + 1);
          setInputs(nextInputs);
          setIndex(nextIndex);
          return;
        }
        // extend endless lists
        if ((config.mode === "time") && s.words.length - nextIndex < 40) {
          setWords((w) => [...w, ...generateWords(50, config)]);
        }
        if (config.mode === "zen") setWords((w) => [...w.slice(0, s.index), cur]);
        setInputs(nextInputs);
        setIndex(nextIndex);
        return;
      }

      const next = cur + ch;
      if (next.length > (target?.length ?? 999) + 19) return; // cap extra letters
      const pos = cur.length;
      if (target === null || target[pos] === ch) keys.current.correct++;
      else { keys.current.incorrect++; secondKeys.current.errors++; }
      secondKeys.current.chars++;
      const nextInputs = [...s.inputs];
      nextInputs[s.index] = next;
      setInputs(nextInputs);
      // words/quote mode: finishing last word exactly ends test without space
      if (target !== null && s.index === s.words.length - 1 && next === target && config.mode !== "time") {
        finish(nextInputs, s.index);
      }
    },
    [config, finish],
  );

  const backspace = useCallback((wholeWord: boolean) => {
    const s = state.current;
    if (s.result || !s.startedAt) return;
    setLastKeyAt(performance.now());
    const cur = s.inputs[s.index] ?? "";
    if (cur === "") {
      // may go back only into a word that was typed incorrectly
      const prev = s.index - 1;
      if (prev < 0) return;
      const prevTarget = config.mode === "zen" ? s.inputs[prev] : s.words[prev];
      if (s.inputs[prev] === prevTarget) return;
      const nextInputs = s.inputs.slice(0, s.index);
      if (wholeWord) nextInputs[prev] = "";
      setInputs(nextInputs);
      setIndex(prev);
      return;
    }
    const nextInputs = [...s.inputs];
    nextInputs[s.index] = wholeWord ? "" : cur.slice(0, -1);
    setInputs(nextInputs);
  }, [config.mode]);

  const finishZen = useCallback(() => {
    if (config.mode === "zen") finish(state.current.inputs, state.current.index);
  }, [config.mode, finish]);

  return {
    words, inputs, index, startedAt, elapsed, result, lastKeyAt,
    typeChar, backspace, reset, finishZen,
  };
}
