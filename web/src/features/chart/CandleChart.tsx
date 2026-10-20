"use client";

import {
  CandlestickSeries,
  ColorType,
  createChart,
  type CandlestickData,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import { usePriceStore } from "@/features/market/store";
import { nextLiveCandle } from "./liveCandle";
import type { Candle } from "./pairs";

// Кольори — як у темі сайту (layout.tsx): акцент для росту, червоний для падіння.
const UP = "#acd157";
const DOWN = "#f87171";

function toChartCandle(c: Candle): CandlestickData<UTCTimestamp> {
  return { ...c, time: c.time as UTCTimestamp };
}

type Props = {
  symbol: string;
  candles: Candle[];
  /** false — живих цін нема (мок), остання свічка не оновлюється. */
  live: boolean;
};

export function CandleChart({ symbol, candles, live }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const lastCandleRef = useRef<Candle | null>(null);

  // Графік створюємо один раз і знищуємо в cleanup (Strict Mode — теж коректно).
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart: IChartApi = createChart(container, {
      autoSize: true, // сам підлаштовується під розмір контейнера
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "rgba(255, 255, 255, 0.6)",
      },
      grid: {
        vertLines: { color: "rgba(255, 255, 255, 0.05)" },
        horzLines: { color: "rgba(255, 255, 255, 0.05)" },
      },
      rightPriceScale: { borderColor: "rgba(255, 255, 255, 0.1)" },
      timeScale: { borderColor: "rgba(255, 255, 255, 0.1)", timeVisible: true },
    });
    // API v5: addSeries(CandlestickSeries, …), не addCandlestickSeries (це v4).
    seriesRef.current = chart.addSeries(CandlestickSeries, {
      upColor: UP,
      downColor: DOWN,
      borderVisible: false,
      wickUpColor: UP,
      wickDownColor: DOWN,
    });

    return () => {
      seriesRef.current = null;
      chart.remove();
    };
  }, []);

  // Історія з /api/candles → у графік.
  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;
    series.setData(candles.map(toChartCandle));
    lastCandleRef.current = candles.at(-1) ?? null;
  }, [candles]);

  // Жива свічка: підписка на стор без рендерів React.
  // series.update з тим самим time міняє останню свічку, з новим — додає одну. Дублів нема.
  useEffect(() => {
    if (!live) return;
    return usePriceStore.subscribe((state, prev) => {
      const ticker = state.prices[symbol];
      if (!ticker || ticker === prev.prices[symbol]) return;
      const last = lastCandleRef.current;
      const series = seriesRef.current;
      if (!last || !series) return;

      const next = nextLiveCandle(last, Number(ticker.price), ticker.ts);
      if (!next) return;
      lastCandleRef.current = next;
      series.update(toChartCandle(next));
    });
  }, [symbol, live]);

  return <div ref={containerRef} className="h-80 w-full sm:h-105" />;
}
