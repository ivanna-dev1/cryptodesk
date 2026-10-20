// Пари, для яких є графік. Той самий список, що й у ws-server (coinbase.ts, SYMBOLS).
// Route handler приймає лише їх — довільний рядок на біржу не підемо.
export const CHART_SYMBOLS = [
  "BTC-USD",
  "ETH-USD",
  "SOL-USD",
  "XRP-USD",
  "ADA-USD",
  "DOGE-USD",
  "LTC-USD",
  "AVAX-USD",
] as const;

export type ChartSymbol = (typeof CHART_SYMBOLS)[number];

export function isChartSymbol(value: string): value is ChartSymbol {
  return (CHART_SYMBOLS as readonly string[]).includes(value);
}

// Свічки по 15 хв за останню добу: 24 × 4 = 96 штук.
export const CANDLE_SECONDS = 15 * 60;
export const CANDLES_PER_DAY = (24 * 60 * 60) / CANDLE_SECONDS;

/** Свій формат свічки (не формат біржі). time — початок свічки в секундах (UTC). */
export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};
