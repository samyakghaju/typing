// samyaktypes server: serves the Next.js app and runs the multiplayer race rooms.
// Start:  node server.mjs          (production, after `npm run build`)
//         node server.mjs --dev    (development with hot reload)
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import next from "next";
import { WebSocketServer } from "ws";

const dev = process.argv.includes("--dev");
const port = Number(process.env.PORT) || 3000;
const hostname = "0.0.0.0";

const MAX_PLAYERS = 4;
const COUNTDOWN_MS = 3500;
const RACE_LIMIT_MS = 4 * 60 * 1000; // a race never runs longer than this
const COLORS = ["orange", "blue", "purple", "silver"]; // one per slot: P1 P2 (left) P3 P4 (right)
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I/O, fewer mix-ups

/** @type {Map<string, Room>} */
const rooms = new Map();

function makeCode() {
  for (let tries = 0; tries < 50; tries++) {
    let code = "";
    for (let i = 0; i < 5; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!rooms.has(code)) return code;
  }
  return null;
}

function cleanName(raw) {
  const name = String(raw ?? "")
    .replace(/[^\x20-\x7E]/g, "")
    .trim()
    .slice(0, 12);
  return name || "Racer";
}

function publicPlayer(p) {
  return { id: p.id, name: p.name, color: p.color, slot: p.slot, pct: p.pct, wpm: p.wpm, place: p.place, time: p.time };
}

function snapshot(room) {
  return {
    t: "state",
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    players: [...room.players.values()].map(publicPlayer),
  };
}

function send(ws, msg) {
  if (ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function broadcast(room, msg) {
  const data = JSON.stringify(msg);
  for (const p of room.players.values()) if (p.ws.readyState === 1) p.ws.send(data);
}

function resetToLobby(room) {
  clearTimeout(room.goTimer);
  clearTimeout(room.limitTimer);
  room.phase = "lobby";
  room.text = "";
  room.finished = 0;
  for (const p of room.players.values()) {
    p.pct = 0;
    p.wpm = 0;
    p.place = 0;
    p.time = 0;
  }
}

function endRace(room) {
  if (room.phase !== "racing" && room.phase !== "countdown") return;
  clearTimeout(room.limitTimer);
  room.phase = "done";
  broadcast(room, snapshot(room));
}

function checkAllDone(room) {
  const all = [...room.players.values()];
  if (all.length && all.every((p) => p.place > 0)) endRace(room);
}

function removePlayer(ws) {
  const info = ws.__info;
  if (!info) return;
  const room = rooms.get(info.code);
  ws.__info = null;
  if (!room) return;
  room.players.delete(info.id);
  if (room.players.size === 0) {
    clearTimeout(room.goTimer);
    clearTimeout(room.limitTimer);
    rooms.delete(room.code);
    return;
  }
  if (room.hostId === info.id) room.hostId = room.players.keys().next().value;
  if (room.phase === "countdown" && room.players.size < 1) resetToLobby(room);
  broadcast(room, snapshot(room));
  if (room.phase === "racing") checkAllDone(room);
}

function addPlayer(ws, room, name) {
  const used = new Set([...room.players.values()].map((p) => p.slot));
  let slot = 0;
  while (used.has(slot)) slot++;
  const color = COLORS[slot];
  const id = randomBytes(4).toString("hex");
  const player = { id, name, color, slot, ws, pct: 0, wpm: 0, place: 0, time: 0, lastProgress: 0 };
  room.players.set(id, player);
  ws.__info = { code: room.code, id };
  send(ws, { t: "joined", id });
  broadcast(room, snapshot(room));
}

function handle(ws, raw) {
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return;
  }
  if (!msg || typeof msg.t !== "string") return;

  if (msg.t === "create") {
    if (ws.__info) return;
    const code = makeCode();
    if (!code) return send(ws, { t: "error", msg: "Server is busy, try again." });
    const room = { code, hostId: "", phase: "lobby", text: "", finished: 0, startedAt: 0, players: new Map() };
    rooms.set(code, room);
    addPlayer(ws, room, cleanName(msg.name));
    room.hostId = ws.__info.id;
    broadcast(room, snapshot(room));
    return;
  }

  if (msg.t === "join") {
    if (ws.__info) return;
    const room = rooms.get(String(msg.code ?? "").toUpperCase().trim());
    if (!room) return send(ws, { t: "error", msg: "No room with that code." });
    if (room.phase !== "lobby") return send(ws, { t: "error", msg: "That race already started." });
    if (room.players.size >= MAX_PLAYERS) return send(ws, { t: "error", msg: "That room is full (4 players)." });
    addPlayer(ws, room, cleanName(msg.name));
    return;
  }

  const info = ws.__info;
  if (!info) return;
  const room = rooms.get(info.code);
  const me = room?.players.get(info.id);
  if (!room || !me) return;

  if (msg.t === "start") {
    if (room.hostId !== me.id || room.phase !== "lobby") return;
    const text = String(msg.text ?? "");
    if (text.length < 20 || text.length > 900 || /[^\x20-\x7E]/.test(text)) return;
    room.text = text;
    room.phase = "countdown";
    room.finished = 0;
    broadcast(room, snapshot(room));
    broadcast(room, { t: "countdown", ms: COUNTDOWN_MS, text });
    room.goTimer = setTimeout(() => {
      room.phase = "racing";
      room.startedAt = Date.now();
      broadcast(room, snapshot(room));
      room.limitTimer = setTimeout(() => endRace(room), RACE_LIMIT_MS);
    }, COUNTDOWN_MS);
    return;
  }

  if (msg.t === "progress") {
    if (room.phase !== "racing" || me.place) return;
    const now = Date.now();
    const typed = Math.max(0, Math.min(Number(msg.chars) || 0, room.text.length));
    if (typed < room.text.length && now - me.lastProgress < 40) return; // ignore flooding, never the finish
    me.lastProgress = now;
    me.pct = typed / room.text.length;
    const mins = Math.max((now - room.startedAt) / 60000, 1 / 600);
    me.wpm = Math.round(typed / 5 / mins);
    if (typed >= room.text.length) {
      me.place = ++room.finished;
      me.time = now - room.startedAt;
      me.pct = 1;
      me.wpm = Math.round(room.text.length / 5 / (me.time / 60000));
      broadcast(room, snapshot(room));
      checkAllDone(room);
    } else {
      broadcast(room, { t: "p", id: me.id, pct: me.pct, wpm: me.wpm });
    }
    return;
  }

  if (msg.t === "again") {
    if (room.hostId !== me.id || room.phase !== "done") return;
    resetToLobby(room);
    broadcast(room, snapshot(room));
    return;
  }

  if (msg.t === "leave") removePlayer(ws);
}

const app = next({ dev, hostname, port });
const handleNext = app.getRequestHandler();
await app.prepare();
const upgradeNext = app.getUpgradeHandler();

const server = createServer((req, res) => handleNext(req, res));
const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });

server.on("upgrade", (req, socket, head) => {
  if ((req.url ?? "").split("?")[0] === "/ws") {
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
  } else {
    upgradeNext(req, socket, head); // Next's own dev hot-reload socket
  }
});

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.on("pong", () => (ws.isAlive = true));
  ws.on("message", (data) => handle(ws, data.toString()));
  ws.on("close", () => removePlayer(ws));
  ws.on("error", () => removePlayer(ws));
});

// keep connections alive through proxies and drop dead ones
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 25_000);

server.listen(port, hostname, () => {
  console.log(`samyaktypes ready on http://localhost:${port}${dev ? " (dev)" : ""}`);
});
