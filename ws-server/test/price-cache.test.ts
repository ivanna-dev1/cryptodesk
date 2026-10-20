// Тест throttle / batch: кеш цін + flush раз на інтервал, без WebSocket і мережі.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPriceCache } from "../src/price-cache.js";
import type { Ticker } from "../src/protocol.js";

const SYMBOLS = ["BTC-USD", "ETH-USD", "SOL-USD"];
const INTERVAL_MS = 500;

function ticker(symbol: string, price: string): Ticker {
  return { symbol, price, change24h: "0.00", volume24h: "1", ts: Date.now() };
}

describe("createPriceCache", () => {
  it("кілька оновлень пари → один запис з останньою ціною, лише змінені пари", () => {
    const prices = createPriceCache(SYMBOLS);
    prices.set(ticker("BTC-USD", "100"));
    prices.set(ticker("BTC-USD", "101"));
    prices.set(ticker("BTC-USD", "102"));
    prices.set(ticker("ETH-USD", "50"));

    const data = prices.takeChanged();
    expect(data.map((t) => [t.symbol, t.price])).toEqual([
      ["BTC-USD", "102"],
      ["ETH-USD", "50"],
    ]);
  });

  it("після takeChanged без нових оновлень — порожньо", () => {
    const prices = createPriceCache(SYMBOLS);
    prices.set(ticker("BTC-USD", "100"));
    prices.takeChanged();

    expect(prices.takeChanged()).toEqual([]);
  });

  it("snapshot — усі ціни в порядку symbols, не залежить від takeChanged", () => {
    const prices = createPriceCache(SYMBOLS);
    prices.set(ticker("SOL-USD", "10"));
    prices.set(ticker("BTC-USD", "100"));
    prices.takeChanged();

    expect(prices.size).toBe(2);
    expect(prices.snapshot().map((t) => t.symbol)).toEqual(["BTC-USD", "SOL-USD"]);
  });
});

describe("throttle: update раз на інтервал", () => {
  let updates: Ticker[][];
  let prices: ReturnType<typeof createPriceCache>;

  beforeEach(() => {
    vi.useFakeTimers();
    updates = [];
    prices = createPriceCache(SYMBOLS);
    // Те саме, що flush в index.ts: шлемо update лише якщо є зміни.
    setInterval(() => {
      const data = prices.takeChanged();
      if (data.length > 0) updates.push(data);
    }, INTERVAL_MS);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("багато оновлень за один інтервал → один update", () => {
    for (let i = 0; i < 20; i++) {
      prices.set(ticker("BTC-USD", String(100 + i)));
      vi.advanceTimersByTime(10); // 20 × 10 мс = 200 мс < інтервалу
    }
    expect(updates).toHaveLength(0); // ще рано

    vi.advanceTimersByTime(INTERVAL_MS);
    expect(updates).toHaveLength(1);
    expect(updates[0]).toHaveLength(1);
    expect(updates[0][0].price).toBe("119");
  });

  it("без змін — update не шлеться", () => {
    prices.set(ticker("ETH-USD", "50"));
    vi.advanceTimersByTime(INTERVAL_MS);
    expect(updates).toHaveLength(1);

    vi.advanceTimersByTime(INTERVAL_MS * 5);
    expect(updates).toHaveLength(1);
  });

  it("у кожному update — лише пари, змінені за цей інтервал", () => {
    prices.set(ticker("BTC-USD", "100"));
    prices.set(ticker("ETH-USD", "50"));
    vi.advanceTimersByTime(INTERVAL_MS);

    prices.set(ticker("SOL-USD", "10"));
    vi.advanceTimersByTime(INTERVAL_MS);

    expect(updates.map((u) => u.map((t) => t.symbol))).toEqual([
      ["BTC-USD", "ETH-USD"],
      ["SOL-USD"],
    ]);
  });
});
