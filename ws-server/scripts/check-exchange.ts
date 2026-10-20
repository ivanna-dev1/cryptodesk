// Перевірка біржі: підключитися, вивести 5 тікерів, вийти.
// Запуск: npm run check-exchange            (Coinbase)
//         npm run check-exchange -- kraken  (запасний варіант)
import WebSocket from "ws";

const LIMIT = 5;
const TIMEOUT_MS = 15_000;

const exchanges = {
  coinbase: {
    url: "wss://ws-feed.exchange.coinbase.com",
    subscribe: {
      type: "subscribe",
      product_ids: ["BTC-USD", "ETH-USD", "SOL-USD"],
      channels: ["ticker"],
    },
    isTicker: (msg: Record<string, unknown>) => msg.type === "ticker",
  },
  kraken: {
    url: "wss://ws.kraken.com/v2",
    subscribe: {
      method: "subscribe",
      params: { channel: "ticker", symbol: ["BTC/USD", "ETH/USD", "SOL/USD"] },
    },
    isTicker: (msg: Record<string, unknown>) => msg.channel === "ticker" && Array.isArray(msg.data),
  },
};

const name = (process.argv[2] ?? "coinbase") as keyof typeof exchanges;
const exchange = exchanges[name];
if (!exchange) {
  console.error(`Unknown exchange: ${name}. Use: coinbase | kraken`);
  process.exit(1);
}

console.log(`Connecting to ${name}: ${exchange.url}`);
const socket = new WebSocket(exchange.url);
let count = 0;

const timer = setTimeout(() => {
  console.error(`FAIL: no tickers in ${TIMEOUT_MS / 1000} s`);
  socket.terminate();
  process.exit(1);
}, TIMEOUT_MS);

// Підписку надсилаємо одразу після open, інакше біржа закриє з'єднання.
socket.on("open", () => socket.send(JSON.stringify(exchange.subscribe)));

socket.on("message", (raw) => {
  const msg = JSON.parse(raw.toString());
  // Після close() біржа ще може дослати кілька повідомлень з буфера.
  if (count >= LIMIT || !exchange.isTicker(msg)) return;

  count++;
  console.log(JSON.stringify(msg));
  if (count >= LIMIT) {
    clearTimeout(timer);
    console.log(`OK: ${name} sends tickers`);
    socket.close();
  }
});

socket.on("error", (err) => {
  clearTimeout(timer);
  console.error(`FAIL: ${err.message}`);
  process.exit(1);
});
