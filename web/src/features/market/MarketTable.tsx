"use client";

import { MarketRow } from "./MarketRow";
import { usePriceStore } from "./store";

// Таблиця підписана лише на список символів (змінюється тільки при snapshot),
// а не на ціни. Тому оновлення цін таблицю не перерендерюють.
export function MarketTable() {
  const symbols = usePriceStore((s) => s.symbols);

  if (symbols.length === 0) {
    return <p className="text-foreground/60">Завантаження цін…</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-foreground/10">
      <table className="w-full text-sm">
        <thead className="bg-foreground/5 text-foreground/60">
          <tr>
            <th className="px-4 py-2 text-left font-medium">Пара</th>
            <th className="px-4 py-2 text-right font-medium">Ціна</th>
            <th className="px-4 py-2 text-right font-medium">Зміна 24 год</th>
            <th className="px-4 py-2 text-right font-medium">Обсяг 24 год</th>
          </tr>
        </thead>
        <tbody>
          {symbols.map((symbol) => (
            <MarketRow key={symbol} symbol={symbol} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
