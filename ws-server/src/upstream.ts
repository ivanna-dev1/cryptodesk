// Одне з'єднання з біржею: підписка, перепідключення з exponential backoff, статус up / down.
import WebSocket from "ws";

const MIN_DELAY_MS = 1_000;
const MAX_DELAY_MS = 30_000;
// Якщо від біржі тиша довше — вважаємо з'єднання мертвим (напр. зник інтернет,
// а TCP ще не помітив) і перепідключаємось.
const IDLE_TIMEOUT_MS = 30_000;
const PING_INTERVAL_MS = 10_000;

type UpstreamOptions = {
  url: string;
  subscribe: object;
  // Повертає true, якщо повідомлення — корисні дані (тікер).
  onMessage: (msg: unknown) => boolean;
  onStatus: (status: "up" | "down") => void;
};

export function connectUpstream(options: UpstreamOptions) {
  let socket: WebSocket | null = null;
  let attempt = 0;
  let isUp = false;
  let stopped = false;
  let lastActivity = 0;
  let pingTimer: NodeJS.Timeout | undefined;
  let reconnectTimer: NodeJS.Timeout | undefined;

  function setStatus(up: boolean) {
    if (up === isUp) return;
    isUp = up;
    options.onStatus(up ? "up" : "down");
  }

  function connect() {
    console.log(`upstream: connecting to ${options.url}`);
    const ws = new WebSocket(options.url);
    socket = ws;

    ws.on("open", () => {
      ws.send(JSON.stringify(options.subscribe));
      lastActivity = Date.now();
      pingTimer = setInterval(() => {
        if (Date.now() - lastActivity > IDLE_TIMEOUT_MS) {
          console.warn("upstream: no data, reconnecting");
          ws.terminate(); // далі спрацює "close" → reconnect
          return;
        }
        ws.ping();
      }, PING_INTERVAL_MS);
    });

    ws.on("message", (raw) => {
      lastActivity = Date.now();
      let msg: unknown;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        console.warn("upstream: bad JSON, skipped");
        return;
      }
      if (options.onMessage(msg)) {
        // Пішли дані — з'єднання справжнє, скидаємо backoff.
        attempt = 0;
        setStatus(true);
      }
    });

    ws.on("pong", () => {
      lastActivity = Date.now();
    });

    // Без цього слухача помилка звалила б процес. Після "error" завжди йде "close".
    ws.on("error", (err) => console.error(`upstream error: ${err.message}`));

    ws.on("close", (code) => {
      clearInterval(pingTimer);
      socket = null;
      setStatus(false);
      if (stopped) return;

      const delay = Math.min(MIN_DELAY_MS * 2 ** attempt, MAX_DELAY_MS);
      attempt++;
      console.log(`upstream: closed (${code}), reconnect in ${delay / 1000} s`);
      reconnectTimer = setTimeout(connect, delay);
    });
  }

  connect();

  return {
    stop() {
      stopped = true;
      clearTimeout(reconnectTimer);
      clearInterval(pingTimer);
      socket?.terminate();
    },
  };
}
