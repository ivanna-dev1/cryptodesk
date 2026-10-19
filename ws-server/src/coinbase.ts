// Біржа Coinbase Exchange: адреса, підписка і нормалізатор у наш Ticker.
// Заміна біржі = заміна цього файлу (адреса + normalizeTicker).
// ⚠️ Це фід Coinbase Exchange. У Advanced Trade інші поля.
import type { Ticker } from "./protocol.js";

export const COINBASE_URL = "wss://ws-feed.exchange.coinbase.com";

// Порядок тут = порядок рядків у snapshot.
export const SYMBOLS = [
  "BTC-USD",
  "ETH-USD",
  "SOL-USD",
  "XRP-USD",
  "ADA-USD",
  "DOGE-USD",
  "LTC-USD",
  "AVAX-USD",
];

// Надсилати одразу після open, інакше біржа закриє з'єднання.
export const subscribeMessage = {
  type: "subscribe",
  product_ids: SYMBOLS,
  channels: ["ticker"],
};

type CoinbaseTicker = {
  type: "ticker";
  product_id: string;
  price: string;
  open_24h: string;
  volume_24h: string;
  time: string; // ISO, напр. "2026-10-19T18:00:00.123456Z"
};

function isCoinbaseTicker(msg: unknown): msg is CoinbaseTicker {
  if (typeof msg !== "object" || msg === null) return false;
  const m = msg as Record<string, unknown>;
  return (
    m.type === "ticker" &&
    typeof m.product_id === "string" &&
    typeof m.price === "string" &&
    typeof m.open_24h === "string" &&
    typeof m.volume_24h === "string" &&
    typeof m.time === "string"
  );
}

// Повідомлення біржі → наш Ticker. Не тікер або биті дані → null.
export function normalizeTicker(msg: unknown): Ticker | null {
  if (!isCoinbaseTicker(msg)) return null;

  const price = Number(msg.price);
  const open = Number(msg.open_24h);
  const ts = Date.parse(msg.time);
  if (!Number.isFinite(price) || !Number.isFinite(ts)) return null;

  // Coinbase не дає зміну за 24 год — рахуємо самі: (price − open_24h) / open_24h × 100.
  // Number тут досить: результат — відсоток з 2 знаками, не гроші.
  const change = open > 0 ? ((price - open) / open) * 100 : 0;

  return {
    symbol: msg.product_id,
    price: msg.price, // рядок як є, без float
    change24h: change.toFixed(2),
    volume24h: msg.volume_24h,
    ts,
  };
}
