"use client";

import type { ReactNode } from "react";
import { MarketRow, VOLUME_CELL } from "./MarketRow";
import { usePriceStore } from "./store";

const SKELETON_ROWS = 8;

function TableShell({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[10px] bg-(--card)">
      <table className="w-full text-sm">
        <thead className="text-xs uppercase tracking-wide text-foreground/50">
          <tr className="border-b border-foreground/10">
            <th className="px-3 py-3 text-left font-medium sm:px-4">Пара</th>
            <th className="px-3 py-3 text-right font-medium sm:px-4">Ціна</th>
            <th className="px-3 py-3 text-right font-medium sm:px-4">Зміна 24 год</th>
            <th className={`px-3 py-3 text-right font-medium sm:px-4 ${VOLUME_CELL}`}>
              Обсяг 24 год
            </th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

// Таблиця підписана лише на список символів (змінюється тільки при snapshot),
// а не на ціни. Тому оновлення цін таблицю не перерендерюють.
export function MarketTable() {
  const symbols = usePriceStore((s) => s.symbols);

  return (
    <TableShell>
      {symbols.map((symbol) => (
        <MarketRow key={symbol} symbol={symbol} />
      ))}
    </TableShell>
  );
}

/** Стан завантаження: до першого snapshot показуємо «скелет» таблиці. */
export function MarketTableSkeleton() {
  const bar = "h-4 animate-pulse rounded bg-foreground/10";
  return (
    <TableShell>
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <tr key={i} className="border-b border-foreground/5 last:border-0">
          <td className="px-3 py-3.5 sm:px-4">
            <div className={`${bar} w-20`} />
          </td>
          <td className="px-3 py-3.5 sm:px-4">
            <div className={`${bar} ml-auto w-24`} />
          </td>
          <td className="px-3 py-3.5 sm:px-4">
            <div className={`${bar} ml-auto w-14`} />
          </td>
          <td className={`px-3 py-3.5 sm:px-4 ${VOLUME_CELL}`}>
            <div className={`${bar} ml-auto w-16`} />
          </td>
        </tr>
      ))}
    </TableShell>
  );
}
