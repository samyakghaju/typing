# Monkeytype — behaviors (recon 2026-11-28, theme "serika dark")

## Tokens
bg #323437 · main/caret #e2b714 · sub #646669 · sub-alt #2c2e31 · text #d1d0c5 · error #ca4754 · error-extra #7e2a33 · roundness .5rem
Fonts: Roboto Mono (UI + words), Lexend Deca (logo). Icons: Font Awesome (fas/far/fab).

## Typing test
- Unfocused: #words opacity .25 + blur(4px) (transition .25s), overlay "Click here or press any key to focus" (fa-mouse-pointer).
- Words: 32px, word margin .25em .3em; letter states untyped=sub, correct=text, incorrect=error, extra=error-extra.
- Word with mistake after space: border-bottom 2px error (red underline).
- Caret: main color, width .1em, height 1.2em, rounded, caretFlashSmooth 1s infinite (0/100% opacity 0, 50% 1).
- Active word renders brighter/bold-looking.
- Test ends after last word (words mode) or timer (time mode) -> results screen.

## Results screen
- Left column: "wpm" / "acc" labels (sub, 32px) with values 64px main color.
- Line chart (wpm, raw, errors) spanning right.
- Stat row: test type (words 10 / english), other, raw, characters (correct/incorrect/extra/missed), consistency, time (+ afk %, session).
- Labels 16px sub; values 32px main.
- Action buttons: next test (chevron-right), repeat (sync-alt), practice words (exclamation-triangle), words history (align-left), replay (backward), screenshot (image).
- "Sign in to save your result" line.

## Config bar (≥768px only, else "test settings" button)
punctuation · numbers | time · words · quote · zen · custom | 15 30 60 120 (time) / 10 25 50 100 (words). Active = main color, inactive = sub, hover = text, 125ms.

## Responsive
Logo text hidden <640px; "monkey see" tagline only ≥1024px; content max widths 1536/1280/1024/768/640, padding-inline 2rem (1rem on mobile).
