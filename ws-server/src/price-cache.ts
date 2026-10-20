// Кеш цін + batch: чиста логіка без WebSocket і таймерів — щоб її можна було тестувати.
import type { Ticker } from "./protocol.js";

export type PriceCache = {
  size: number;
  /** Нове значення пари з біржі. Пара позначається як змінена. */
  set(ticker: Ticker): void;
  /** Усі останні ціни в порядку symbols (для snapshot). */
  snapshot(): Ticker[];
  /** Змінені з минулого виклику пари (по одній, з останнім значенням) і скидання списку. [] — змін нема. */
  takeChanged(): Ticker[];
};

export function createPriceCache(symbols: readonly string[]): PriceCache {
  const cache = new Map<string, Ticker>(); // останній тікер кожної пари
  const changed = new Set<string>(); // пари, що змінились з минулого update

  return {
    get size() {
      return cache.size;
    },
    set(ticker) {
      cache.set(ticker.symbol, ticker);
      changed.add(ticker.symbol);
    },
    snapshot() {
      // У порядку symbols — щоб таблиця на фронті не стрибала.
      return symbols.flatMap((symbol) => cache.get(symbol) ?? []);
    },
    takeChanged() {
      const data = [...changed].flatMap((symbol) => cache.get(symbol) ?? []);
      changed.clear();
      return data;
    },
  };
}
