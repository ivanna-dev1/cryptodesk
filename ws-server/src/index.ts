// ws-server: одне з'єднання з біржею → кеш → клієнтам snapshot і update раз на ~500 мс.
import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { ALLOWED_ORIGINS, FLUSH_INTERVAL_MS, HEARTBEAT_INTERVAL_MS, PORT } from "./config.js";
import { COINBASE_URL, SYMBOLS, normalizeTicker, subscribeMessage } from "./coinbase.js";
import { connectUpstream } from "./upstream.js";
import type { ServerMessage, Ticker } from "./protocol.js";

// ---- Кеш цін ----

const cache = new Map<string, Ticker>(); // останній тікер кожної пари
const changed = new Set<string>(); // пари, що змінились з минулого update
let upstreamStatus: "up" | "down" = "down";

function snapshotData(): Ticker[] {
  // У порядку SYMBOLS — щоб таблиця на фронті не стрибала.
  return SYMBOLS.flatMap((symbol) => cache.get(symbol) ?? []);
}

// ---- Клієнти ----

type Client = {
  isAlive: boolean; // для heartbeat
  hasSnapshot: boolean; // update шлемо лише після snapshot
};
const clients = new Map<WebSocket, Client>();

function send(socket: WebSocket, msg: ServerMessage) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(msg));
}

function sendSnapshot(socket: WebSocket, client: Client) {
  send(socket, { type: "snapshot", data: snapshotData() });
  client.hasSnapshot = true;
}

function broadcastStatus() {
  for (const socket of clients.keys()) send(socket, { type: "status", upstream: upstreamStatus });
}

// Раз на FLUSH_INTERVAL_MS: лише змінені пари, одним пакетом (batch + throttle).
function flush() {
  if (changed.size > 0) {
    const data = [...changed].flatMap((symbol) => cache.get(symbol) ?? []);
    changed.clear();
    const payload = JSON.stringify({ type: "update", data } satisfies ServerMessage);
    for (const [socket, client] of clients) {
      if (client.hasSnapshot && socket.readyState === WebSocket.OPEN) socket.send(payload);
    }
  }

  // Клієнти, що підключились, поки кеш був порожній (старт сервера), отримують snapshot тут.
  if (cache.size > 0) {
    for (const [socket, client] of clients) {
      if (!client.hasSnapshot) sendSnapshot(socket, client);
    }
  }
}

// ---- Біржа ----

const upstream = connectUpstream({
  url: COINBASE_URL,
  subscribe: subscribeMessage,
  onMessage(msg) {
    const ticker = normalizeTicker(msg);
    if (!ticker) {
      if (isExchangeError(msg)) console.error("exchange error:", JSON.stringify(msg));
      return false;
    }
    cache.set(ticker.symbol, ticker);
    changed.add(ticker.symbol);
    return true;
  },
  onStatus(status) {
    console.log(`upstream: ${status}`);
    upstreamStatus = status;
    broadcastStatus();
  },
});

function isExchangeError(msg: unknown) {
  return typeof msg === "object" && msg !== null && (msg as { type?: unknown }).type === "error";
}

// ---- HTTP + WebSocket сервер ----

const server = http.createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("ws-server OK. Connect via WebSocket.\n");
});

const wss = new WebSocketServer({ noServer: true });

// Перевірка Origin ще до handshake: чужий сайт отримує 403.
server.on("upgrade", (req, socket, head) => {
  // Слухач лише на час handshake. Далі помилки сокета обробляє сам ws.
  const onSocketError = (err: Error) => console.error(`socket error: ${err.message}`);
  socket.on("error", onSocketError);

  const origin = req.headers.origin;
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) {
    console.warn(`rejected origin: ${origin ?? "(none)"}`);
    socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
    socket.destroy();
    return;
  }

  socket.removeListener("error", onSocketError);
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});

wss.on("connection", (socket: WebSocket) => {
  const client: Client = { isAlive: true, hasSnapshot: false };
  clients.set(socket, client);
  console.log(`client connected (${clients.size})`);

  send(socket, { type: "status", upstream: upstreamStatus });
  if (cache.size > 0) sendSnapshot(socket, client);

  socket.on("pong", () => {
    client.isAlive = true;
  });
  // Клієнт нічого не шле за протоколом — вхідні повідомлення ігноруємо.
  socket.on("error", (err) => console.error(`client error: ${err.message}`));
  socket.on("close", () => {
    clients.delete(socket);
    console.log(`client disconnected (${clients.size})`);
  });
});

// Heartbeat: хто не відповів pong з минулого разу — мертвий, закриваємо.
const heartbeatTimer = setInterval(() => {
  for (const [socket, client] of clients) {
    if (!client.isAlive) {
      socket.terminate(); // "close" прибере його з clients
      continue;
    }
    client.isAlive = false;
    socket.ping();
  }
}, HEARTBEAT_INTERVAL_MS);

const flushTimer = setInterval(flush, FLUSH_INTERVAL_MS);

server.on("error", (err) => {
  console.error(`server error: ${err.message}`); // напр. EADDRINUSE — порт зайнятий
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`ws-server: ws://localhost:${PORT}`);
  console.log(`allowed origins: ${ALLOWED_ORIGINS.join(", ")}`);
});

// ---- Завершення ----

let shuttingDown = false;

function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal}: shutting down`);

  clearInterval(flushTimer);
  clearInterval(heartbeatTimer);
  upstream.stop();
  for (const socket of clients.keys()) socket.close(1001, "server shutdown");
  wss.close();
  server.close(() => process.exit(0));
  // Якщо якийсь клієнт не закрився вчасно — не висимо вічно.
  setTimeout(() => process.exit(0), 2_000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
