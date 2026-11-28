// Common English words (similar to monkeytype's "english" 200 list)
export const ENGLISH = `the be of and a to in he have it that for they with as not on she at by this we you do but from or which one would all will there say who make when can more if no man out other so what time up go about than into could state only new year some take come these know see use get like then first any work now may such give over think most even find day also after way many must look before great back through long where much should well people down own just because good each those feel seem how high too place little world very still nation hand old life tell write become here show house both between need mean call develop under last right move thing general school never same another begin while number part turn real leave might want point form off child few small since against ask late home interest large person end open public follow during present without again hold govern around possible head consider word program problem however lead system set order eye plan run keep face fact group play stand increase early course change help line`.split(
  " ",
);

const PUNCT_END = [".", ",", "!", "?", ";", ":"];

export function generateWords(
  count: number,
  opts: { punctuation?: boolean; numbers?: boolean } = {},
): string[] {
  const out: string[] = [];
  let capitalizeNext = !!opts.punctuation;
  for (let i = 0; i < count; i++) {
    let w = ENGLISH[Math.floor(Math.random() * ENGLISH.length)];
    // avoid immediate repeats
    while (out.length && w === out[out.length - 1]) {
      w = ENGLISH[Math.floor(Math.random() * ENGLISH.length)];
    }
    if (opts.numbers && Math.random() < 0.1) {
      w = String(Math.floor(Math.random() * 10000));
    }
    if (opts.punctuation) {
      if (capitalizeNext) w = w[0].toUpperCase() + w.slice(1);
      capitalizeNext = false;
      if (Math.random() < 0.15) {
        const p = PUNCT_END[Math.floor(Math.random() * PUNCT_END.length)];
        w += p;
        if (p === "." || p === "!" || p === "?") capitalizeNext = true;
      }
    }
    out.push(w);
  }
  if (opts.punctuation && !/[.!?]$/.test(out[out.length - 1])) out[out.length - 1] += ".";
  return out;
}

export const QUOTES = [
  "The only way to do great work is to love what you do. If you haven't found it yet, keep looking.",
  "It is not the critic who counts; not the man who points out how the strong man stumbles.",
  "Simplicity is prerequisite for reliability.",
  "Programs must be written for people to read, and only incidentally for machines to execute.",
  "The best time to plant a tree was twenty years ago. The second best time is now.",
];
