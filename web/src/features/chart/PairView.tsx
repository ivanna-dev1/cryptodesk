"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";
import { ConnectionIndicator } from "@/features/market/ConnectionIndicator";
import { formatChange, formatPrice } from "@/features/market/format";
import { usePriceStore } from "@/features/market/store";
import { IS_MOCK, usePriceStream } from "@/features/market/usePriceStream";
import { CandleChart } from "./CandleChart";
import type { Candle, ChartSymbol } from "./pairs";

async function loadCandles(symbol: string): Promise<Candle[]> {
  const res = await fetch(`/api/candles?symbol=${encodeURIComponent(symbol)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function PairView({ symbol }: { symbol: ChartSymbol }) {
  // Та сама жива ціна, що й на сторінці Ринок (той самий ws-server і стор).
  const status = usePriceStream();
  const [base, quote] = symbol.split("-");

  const candles = useQuery({
    queryKey: ["candles", symbol],
    queryFn: () => loadCandles(symbol),
    staleTime: 60_000, // сервер кешує на 60 с — частіше питати нема сенсу
    refetchOnWindowFocus: false, // інакше setData перемалює графік і зітре живу свічку
  });

  return (
    <section className="flex flex-col gap-4">
      <Link href="/" className="w-fit text-sm text-foreground/60 hover:text-foreground">
        ← Back to Market
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {base} <span className="text-foreground/50">/ {quote}</span>
          </h1>
          {/* У демо-режимі ціна фейкова, а графік — справжній з біржі. Разом вони плутають,
              тому велику ціну не показуємо. */}
          {IS_MOCK ? (
            <p className="mt-1 text-sm text-foreground/60">
              Demo mode: no live price. The chart shows real data from the exchange.
            </p>
          ) : (
            <LivePrice symbol={symbol} />
          )}
        </div>
        <div className="flex items-center gap-3">
          {IS_MOCK && (
            <span className="rounded-full bg-yellow-500/15 px-3 py-1 text-xs text-yellow-300">
              demo data
            </span>
          )}
          <ConnectionIndicator status={status} />
        </div>
      </div>

      <div className="rounded-[10px] bg-(--card) p-3 sm:p-4">
        <p className="mb-3 text-sm text-foreground/60">Last 24 hours · 15-minute candles</p>
        {candles.isPending ? (
          <ChartMessage>Loading chart…</ChartMessage>
        ) : candles.isError ? (
          <ChartMessage>
            <p>Could not load the chart. Please try again later.</p>
            <button
              type="button"
              onClick={() => candles.refetch()}
              className="rounded-full bg-(--accent) px-4 py-1.5 text-sm font-semibold text-(--background)"
            >
              Try again
            </button>
          </ChartMessage>
        ) : (
          // У демо-режимі ціни фейкові — живу свічку не малюємо, щоб не спотворити графік.
          <CandleChart symbol={symbol} candles={candles.data} live={!IS_MOCK} />
        )}
      </div>
    </section>
  );
}

/** Окремий компонент: часті оновлення ціни перерендерюють лише його, а не всю сторінку. */
function LivePrice({ symbol }: { symbol: string }) {
  const ticker = usePriceStore((s) => s.prices[symbol]);
  if (!ticker) {
    return <p className="mt-1 h-10 w-48 animate-pulse rounded bg-foreground/10" />;
  }

  const change = Number(ticker.change24h);
  const changeColor = change > 0 ? "text-(--accent)" : change < 0 ? "text-red-400" : "text-foreground/60";
  return (
    <p className="mt-1 flex items-baseline gap-3">
      <span className="font-mono text-4xl font-semibold tabular-nums">{formatPrice(ticker.price)}</span>
      <span className={`font-mono tabular-nums ${changeColor}`}>
        {formatChange(ticker.change24h)} <span className="text-foreground/50">24h</span>
      </span>
    </p>
  );
}

function ChartMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-80 flex-col items-center justify-center gap-3 text-center text-sm text-foreground/60 sm:h-105">
      {children}
    </div>
  );
}
