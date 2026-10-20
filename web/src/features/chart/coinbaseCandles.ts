// Історія свічок з публічного REST API Coinbase Exchange (без ключа).
// Викликається лише на сервері (route handler /api/candles).
// Заміна біржі = заміна цього файлу (адреса + перетворення у наш Candle).
import { cacheLife } from "next/cache";
import { CANDLE_SECONDS, CANDLES_PER_DAY, type Candle, type ChartSymbol } from "./pairs";

const COINBASE_REST = "https://api.exchange.coinbase.com";

// Coinbase віддає рядок свічки масивом: [time, low, high, open, close, volume].
type CoinbaseCandle = [number, number, number, number, number, number];

function isCoinbaseCandle(row: unknown): row is CoinbaseCandle {
  return Array.isArray(row) && row.length >= 5 && row.every((v) => typeof v === "number");
}

/**
 * Свічки за останню добу, від старих до нових.
 * Результат кешується на сервері на 60 с: усі клієнти за цей час
 * отримують ту саму відповідь, а біржа — один запит на пару.
 * Помилка не кешується (функція кидає виняток).
 */
export async function fetchDayCandles(symbol: ChartSymbol): Promise<Candle[]> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });

  const url = `${COINBASE_REST}/products/${symbol}/candles?granularity=${CANDLE_SECONDS}`;
  // Без User-Agent Coinbase може відповісти 400.
  const res = await fetch(url, { headers: { "User-Agent": "cryptodesk-demo" } });
  if (!res.ok) throw new Error(`Coinbase responded ${res.status}`);

  const body: unknown = await res.json();
  if (!Array.isArray(body)) throw new Error("Unexpected Coinbase response");

  // Біржа дає нові свічки першими і до 300 штук — беремо останню добу і розвертаємо.
  return body
    .filter(isCoinbaseCandle)
    .slice(0, CANDLES_PER_DAY)
    .reverse()
    .map(([time, low, high, open, close]) => ({ time, open, high, low, close }));
}
