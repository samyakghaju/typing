# samyaktypes

A warm, macOS-styled typing test (Next.js + Tailwind v4) with real keyboard sounds and a day/night mode. Visual pass done with the unslop method by Damir Sokolovsky (@heydamir), CC BY 4.0.

## Run
Double-click **start.bat** (Windows). First run installs packages and builds, then opens http://localhost:3000.

- It rebuilds by itself when you change any code, and reinstalls when `package.json` changes. Run `start.bat dev` for live reload while editing.
- Manual: `npm install` then `npm run dev`.

## Features
- Modes: time (15/30/60/120), words (10/25/50/100), quote, zen (shift+enter to finish), custom
- Punctuation / numbers toggles
- Live caret, correct/incorrect/extra letter colors, red underline on mistyped words, 3-line scrolling
- Results: wpm, acc, raw, characters, consistency, time + hoverable wpm/raw/errors chart
- Keyboard click sounds (8 clips cut from a real recording, `public/sounds/`), toggle in the menu bar
- Cozy day / night themes (moon/sun in the menu bar), remembered per browser
- Shortcuts: tab+enter or esc = restart, backspace into mistyped words, ctrl+backspace = delete word

## Where things live
- `src/app/page.tsx` – page + keyboard handling
- `src/hooks/use-typing-test.ts` – typing engine & stats
- `src/components/` – menu bar / mac window / dock (`chrome.tsx`), config bar, typing area, results
- `src/app/globals.css` – theme colors (`--accent`, `--bg`, blobs) for day and `.night`
- `src/hooks/use-key-sound.ts` – sound playback (volume, pitch)
- Brand name: `BRAND` in `src/components/chrome.tsx`
- `docs/research/` – notes extracted from monkeytype.com


## Multiplayer race

Open **Race** in the menu bar. Create a room, share the 5-letter code or the invite link, and up to 4 friends
race in their own car (ember coupe, blue sedan, green hatchback, violet van). Same text for everyone, first car over the line wins.

- `start.bat` runs the race server on your PC (`server.mjs`), so friends on your Wi-Fi can join at `http://<your-pc-ip>:3000`.
- To play with anyone online, deploy it (free):
  1. Put this folder on GitHub (new private repo, push the files; `node_modules` and `.next` are ignored).
  2. On render.com: **New + > Blueprint**, pick the repo. It reads `render.yaml` and gives you a public `https://samyaktypes-xxxx.onrender.com` link.
  3. Share that link. The free plan sleeps after ~15 minutes idle, so the first visit afterwards takes about 50 seconds to wake.
