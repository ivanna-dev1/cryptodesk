import { CANDLE_SECONDS, type Candle } from "./pairs";

/**
 * Нова жива ціна → оновлена остання свічка.
 * - та сама 15-хв свічка → міняємо close, за потреби high / low;
 * - почалась нова свічка → відкриваємо її з цієї ціни;
 * - ціна старіша за останню свічку → null (нічого не робимо).
 */
export function nextLiveCandle(last: Candle, price: number, tsMs: number): Candle | null {
  if (!Number.isFinite(price)) return null;
  const time = Math.floor(tsMs / 1000 / CANDLE_SECONDS) * CANDLE_SECONDS;

  if (time === last.time) {
    return {
      ...last,
      high: Math.max(last.high, price),
      low: Math.min(last.low, price),
      close: price,
    };
  }
  if (time > last.time) {
    return { time, open: price, high: price, low: price, close: price };
  }
  return null;
}
