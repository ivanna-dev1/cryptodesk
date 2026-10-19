"use client";

import { ConnectionIndicator } from "./ConnectionIndicator";
import { MarketTable } from "./MarketTable";
import { IS_MOCK, usePriceStream } from "./usePriceStream";

// Індикатор з'єднання — тут, на сторінці Ринок, а не в шапці:
// інакше WebSocket був би відкритий і на інших сторінках.
export function Market() {
  const status = usePriceStream();

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Ринок</h1>
        <div className="flex items-center gap-3">
          {IS_MOCK && (
            <span className="rounded bg-foreground/10 px-2 py-0.5 text-xs text-foreground/70">
              фейкові дані
            </span>
          )}
          <ConnectionIndicator status={status} />
        </div>
      </div>
      <MarketTable />
    </section>
  );
}
