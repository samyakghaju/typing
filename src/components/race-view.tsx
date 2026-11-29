"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Flag, LogOut, Play } from "lucide-react";
import { Car } from "@/components/car";
import { CapsLockNotice } from "@/components/caps-lock-notice";
import { RaceTrack } from "@/components/race-track";
import { useCapsLock } from "@/hooks/use-caps-lock";
import { generateWords } from "@/lib/words";
import type { useRace } from "@/hooks/use-race";

type Race = ReturnType<typeof useRace>;

const primaryBtn =
  "inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-ink transition-[transform,opacity] duration-150 ease-out hover:opacity-90 active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100";
const quietBtn =
  "inline-flex h-10 items-center gap-2 rounded-lg border border-hairline bg-raised px-4 text-sm font-medium text-text-1 transition-[transform,background-color] duration-150 ease-out hover:bg-card active:scale-[0.97]";
const field =
  "h-10 rounded-lg border border-hairline bg-card px-3 text-sm text-text-1 outline-none transition-colors duration-150 placeholder:text-text-3 focus:border-accent";

function formatTime(ms: number) {
  return `${(ms / 1000).toFixed(1)}s`;
}

/* ---------- 1. choose a name, create or join ---------- */
function Entry({ race, prefillCode }: { race: Race; prefillCode: string }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(prefillCode);
  useEffect(() => {
    try {
      setName(localStorage.getItem("samyaktypes:name") ?? "");
    } catch {}
  }, []);
  const remember = (n: string) => {
    try {
      localStorage.setItem("samyaktypes:name", n);
    } catch {}
  };
  const busy = race.status === "connecting";
  const ready = name.trim().length > 0;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-10 sm:px-8">
      <div className="flex items-end gap-3">
        <Car color="orange" className="w-24 shrink-0" />
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.01em] text-text-1">Race your friends</h1>
          <p className="text-sm text-text-2">Up to 4 players. Same text, first car over the line wins.</p>
        </div>
      </div>

      <label className="flex flex-col gap-1.5 text-xs font-medium text-text-2">
        Your name
        <input
          className={field}
          value={name}
          maxLength={12}
          placeholder="Samyak"
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <div className="flex flex-col gap-3">
        <button
          type="button"
          className={primaryBtn}
          disabled={!ready || busy}
          onClick={() => {
            remember(name.trim());
            race.create(name.trim());
          }}
        >
          <Flag size={16} strokeWidth={1.75} />
          Create a room
        </button>
        <div className="flex items-center gap-3 text-xs text-text-3">
          <span className="h-px grow bg-hairline" />
          or join with a code
          <span className="h-px grow bg-hairline" />
        </div>
        <div className="flex gap-2">
          <input
            className={`${field} w-full font-mono tracking-[0.3em] uppercase`}
            value={code}
            maxLength={5}
            placeholder="ABCDE"
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === "Enter" && ready && code.length === 5) {
                remember(name.trim());
                race.join(code, name.trim());
              }
            }}
          />
          <button
            type="button"
            className={quietBtn}
            disabled={!ready || code.length !== 5 || busy}
            onClick={() => {
              remember(name.trim());
              race.join(code, name.trim());
            }}
          >
            Join
          </button>
        </div>
      </div>

      {busy && <p className="text-sm text-text-3">Connecting…</p>}
      {race.error && <p className="text-sm text-negative">{race.error}</p>}
    </div>
  );
}

/* ---------- the typing line used during the race ---------- */
function RaceText({ text, typed }: { text: string; typed: string }) {
  const curRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    curRef.current?.scrollIntoView({ block: "nearest" });
  }, [typed.length]);
  return (
    <p className="max-h-[132px] overflow-hidden font-mono text-[20px] leading-[44px] break-words text-untyped sm:text-[24px]" style={{ wordSpacing: "0.1em" }}>
      {text.split("").map((ch, i) => {
        let cls = "";
        if (i < typed.length) cls = typed[i] === ch ? "text-text-1" : "rounded-sm bg-negative/20 text-negative";
        const current = i === typed.length;
        return (
          <span
            key={i}
            ref={current ? curRef : undefined}
            className={`${cls} ${current ? "border-b-2 border-accent" : ""}`}
          >
            {ch}
          </span>
        );
      })}
    </p>
  );
}

/* ---------- 2-4. lobby, race, results ---------- */
function Room({ race, playKey }: { race: Race; playKey: (k: "key" | "space" | "back") => void }) {
  const { room, youId, text, goAt } = race;
  const caps = useCapsLock();
  const [copied, setCopied] = useState(false);
  const [typed, setTyped] = useState("");
  const [now, setNow] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastSent = useRef(0);

  const phase = room?.phase ?? "lobby";
  const isHost = room?.hostId === youId;
  const me = room?.players.find((p) => p.id === youId);

  // new race => clear what we typed
  useEffect(() => {
    if (phase === "countdown") setTyped("");
  }, [phase]);

  // tick for the 3-2-1 lights
  useEffect(() => {
    if (phase !== "countdown" && phase !== "racing") return;
    const id = window.setInterval(() => setNow(performance.now()), 80);
    return () => window.clearInterval(id);
  }, [phase]);

  const remaining = goAt - now;
  const live = (phase === "countdown" || phase === "racing") && now >= goAt && !!text && !(me && me.place > 0);

  const correct = useMemo(() => {
    let i = 0;
    while (i < typed.length && typed[i] === text[i]) i++;
    return i;
  }, [typed, text]);

  // tell the server how far we are
  useEffect(() => {
    if (!live || typed.length === 0) return;
    const finished = correct >= text.length;
    const wait = finished ? 0 : Math.max(0, 70 - (performance.now() - lastSent.current));
    const id = window.setTimeout(() => {
      lastSent.current = performance.now();
      race.progress(correct);
    }, wait);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [correct, live]);

  const typeChar = useCallback(
    (ch: string) => {
      setTyped((t) => (t.length >= text.length ? t : t + ch));
    },
    [text.length],
  );

  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        if (e.key === "Backspace") {
          e.preventDefault();
          playKey("back");
          setTyped((t) => t.replace(/\S*\s*$/, ""));
        }
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        if (!e.repeat) playKey("back");
        setTyped((t) => t.slice(0, -1));
      } else if (e.key.length === 1) {
        e.preventDefault();
        if (!e.repeat) playKey(e.key === " " ? "space" : "key");
        typeChar(e.key);
      }
    };
    window.addEventListener("keydown", onKey);
    inputRef.current?.focus({ preventScroll: true });
    return () => window.removeEventListener("keydown", onKey);
  }, [live, typeChar, playKey]);

  if (!room) return null;
  const players = room.players;
  const link = typeof window === "undefined" ? "" : `${location.origin}/race?room=${room.code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const standings = [...players].sort((a, b) => (a.place || 99) - (b.place || 99) || b.pct - a.pct);

  return (
    <div className="flex flex-col gap-6 px-4 pt-6 pb-8 sm:px-8">
      {/* header strip: code + leave */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-text-2">Room</span>
          <span className="flex gap-1">
            {room.code.split("").map((c, i) => (
              <span key={i} className="keycap font-mono text-sm">
                {c}
              </span>
            ))}
          </span>
          <button type="button" onClick={copy} className={`${quietBtn} h-8 px-3 text-xs`}>
            {copied ? <Check size={14} strokeWidth={2} /> : <Copy size={14} strokeWidth={1.75} />}
            {copied ? "Link copied" : "Copy invite link"}
          </button>
        </div>
        <button type="button" onClick={race.leave} className={`${quietBtn} h-8 px-3 text-xs`}>
          <LogOut size={14} strokeWidth={1.75} />
          Leave
        </button>
      </div>

      <div className="relative">
        <RaceTrack players={players} youId={youId} racing={phase === "racing"} />
        {/* 3-2-1 lights */}
        {phase === "countdown" && remaining > -600 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl glass-soft">
            <span key={remaining > 0 ? Math.ceil(remaining / 1000) : "go"} className="materialize font-mono text-6xl font-semibold tracking-[-0.03em] text-accent">
              {remaining > 0 ? Math.ceil(remaining / 1000) : "Go"}
            </span>
          </div>
        )}
      </div>

      {phase === "lobby" && (
        <div className="flex flex-col items-start gap-4">
          <p className="text-sm text-text-2">
            {players.length === 1
              ? "You're the only one here. Share the code or the invite link, then start when everyone's in."
              : `${players.length} racers in the lobby.`}
          </p>
          {isHost ? (
            <button type="button" className={primaryBtn} onClick={() => race.start(generateWords(35).join(" "))}>
              <Play size={16} strokeWidth={1.75} />
              Start race
            </button>
          ) : (
            <p className="text-sm text-text-3">Waiting for the host to start…</p>
          )}
        </div>
      )}

      {(phase === "countdown" || phase === "racing") && text && (
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between text-xs text-text-2">
            {caps ? <CapsLockNotice /> : <span>{me && me.place > 0 ? `You finished #${me.place}` : "Type the text below"}</span>}
            <span className="font-mono text-accent tabular-nums">{me?.wpm ?? 0} wpm</span>
          </div>
          <RaceText text={text} typed={typed} />
          <textarea
            ref={inputRef}
            className="pointer-events-none absolute -z-10 h-0 w-0 opacity-0"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Race input"
            onInput={(e) => {
              const data = (e.nativeEvent as InputEvent).data;
              if (data) for (const ch of data) typeChar(ch);
              e.currentTarget.value = "";
            }}
          />
        </div>
      )}

      {phase === "done" && (
        <div className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-xl border border-hairline">
            {standings.map((p, i) => (
              <div
                key={p.id}
                className={`flex items-center gap-4 px-4 py-3 ${i > 0 ? "border-t border-hairline" : ""} ${p.id === youId ? "bg-raised" : ""}`}
              >
                <span className="w-6 font-mono text-lg font-semibold text-text-3">{p.place > 0 ? p.place : "–"}</span>
                <Car color={p.color} className="w-16 shrink-0" />
                <span className="grow text-sm font-semibold text-text-1">
                  {p.name}
                  {p.id === youId && <span className="pl-2 text-xs font-normal text-text-3">you</span>}
                </span>
                <span className="font-mono text-sm text-text-2 tabular-nums">
                  {p.place > 0 ? formatTime(p.time) : `${Math.round(p.pct * 100)}%`}
                </span>
                <span className="w-20 text-right font-mono text-lg font-semibold text-accent tabular-nums">
                  {p.wpm}
                  <span className="pl-1 text-[11px] font-normal text-text-3">wpm</span>
                </span>
              </div>
            ))}
          </div>
          {isHost ? (
            <button type="button" className={`${primaryBtn} self-start`} onClick={race.again}>
              <Play size={16} strokeWidth={1.75} />
              Race again
            </button>
          ) : (
            <p className="text-sm text-text-3">Waiting for the host to start another race…</p>
          )}
        </div>
      )}
    </div>
  );
}

export function RaceView({ race, prefillCode, playKey }: { race: Race; prefillCode: string; playKey: (k: "key" | "space" | "back") => void }) {
  if (!race.room) return <Entry race={race} prefillCode={prefillCode} />;
  return <Room race={race} playKey={playKey} />;
}
