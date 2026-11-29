export type Mode = "time" | "words" | "quote" | "zen" | "custom";

export interface TestConfig {
  mode: Mode;
  time: number; // seconds
  words: number;
  punctuation: boolean;
  numbers: boolean;
  customText: string; // used by "custom" (Your text)
}

export interface WpmSample {
  second: number;
  wpm: number;
  raw: number;
  errors: number;
}

export interface TestResult {
  wpm: number;
  raw: number;
  acc: number;
  steadiness: number;
  correct: number;
  incorrect: number;
  extra: number;
  missed: number;
  time: number; // seconds
  samples: WpmSample[];
  config: TestConfig;
}
