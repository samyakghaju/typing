"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CarColor } from "@/components/car";

export type RacePlayer = {
  id: string;
  name: string;
  color: CarColor;
  slot: number;
  pct: number;
  wpm: number;
  place: number;
  time: number;
};

export type RaceState = {
  code: string;
  hostId: string;
  phase: "lobby" | "countdown" | "racing" | "done";
  players: RacePlayer[];
};

type Status = "idle" | "connecting" | "open" | "closed";

/** One WebSocket to the server, plus the room state it keeps pushing to us. */
export function useRace() {
  const wsRef = useRef<WebSocket | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<RaceState | null>(null);
  const [youId, setYouId] = useState<string>("");
  const [text, setText] = useState("");
  /** performance.now() moment the green light shows */
  const [goAt, setGoAt] = useState(0);

  const connect = useCallback((first: object) => {
    wsRef.current?.close();
    setError(null);
    setStatus("connecting");
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    wsRef.current = ws;
    ws.onopen = () => {
      setStatus("open");
      ws.send(JSON.stringify(first));
    };
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === "joined") setYouId(m.id);
      else if (m.t === "state") {
        setRoom({ code: m.code, hostId: m.hostId, phase: m.phase, players: m.players });
      } else if (m.t === "p") {
        setRoom((r) =>
          r ? { ...r, players: r.players.map((p) => (p.id === m.id ? { ...p, pct: m.pct, wpm: m.wpm } : p)) } : r,
        );
      } else if (m.t === "countdown") {
        setText(m.text);
        setGoAt(performance.now() + m.ms);
      } else if (m.t === "error") {
        setError(m.msg);
        ws.close();
      }
    };
    ws.onclose = () => {
      setStatus((s) => (s === "open" ? "closed" : s === "connecting" ? "closed" : s));
      if (wsRef.current === ws) wsRef.current = null;
    };
    ws.onerror = () => setError("Can't reach the race server.");
  }, []);

  const send = useCallback((msg: object) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
  }, []);

  const create = useCallback((name: string) => connect({ t: "create", name }), [connect]);
  const join = useCallback((code: string, name: string) => connect({ t: "join", code, name }), [connect]);
  const start = useCallback((raceText: string) => send({ t: "start", text: raceText }), [send]);
  const progress = useCallback((chars: number) => send({ t: "progress", chars }), [send]);
  const again = useCallback(() => send({ t: "again" }), [send]);
  const leave = useCallback(() => {
    send({ t: "leave" });
    wsRef.current?.close();
    wsRef.current = null;
    setRoom(null);
    setYouId("");
    setStatus("idle");
    setError(null);
  }, [send]);

  useEffect(() => () => wsRef.current?.close(), []);

  return { status, error, setError, room, youId, text, goAt, create, join, start, progress, again, leave };
}
