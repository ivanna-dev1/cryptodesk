"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useEffect, useRef, type MouseEvent } from "react";
import { isChartSymbol } from "@/features/chart/pairs";
import { formatChange, formatPrice, formatVolume } from "./format";
import { usePriceStore } from "./store";

// На вузькому екрані колонку обсягу ховаємо — ціна і зміна важливіші.
export const VOLUME_CELL = "hidden sm:table-cell";

const FLASH_MS = 600;
const FLASH_UP = "bg-(--accent)/20";
const FLASH_DOWN = "bg-red-500/20";

type Props = { symbol: string };

// React.memo + пропс-рядок: таблиця перерендерилась — рядок ні.
// Рядок підписаний лише на свою пару: змінилась ціна BTC — оновиться лише рядок BTC.
export const MarketRow = memo(function MarketRow({ symbol }: Props) {
  const ticker = usePriceStore((s) => s.prices[symbol]);
  const router = useRouter();
  const priceCellRef = useRef<HTMLTableCellElement>(null);
  const prevPriceRef = useRef<string | undefined>(undefined);
  const price = ticker?.price;

  // Підсвітка: порівнюємо з попередньою ціною і вішаємо CSS-клас на ~600 мс.
  // Клас ставимо напряму в DOM — без зайвого рендеру.
  useEffect(() => {
    const prev = prevPriceRef.current;
    prevPriceRef.current = price;
    const cell = priceCellRef.current;
    if (!cell || prev === undefined || price === undefined) return;

    const diff = Number(price) - Number(prev);
    if (diff === 0) return;

    cell.classList.remove(FLASH_UP, FLASH_DOWN);
    cell.classList.add(diff > 0 ? FLASH_UP : FLASH_DOWN);
    const timer = setTimeout(() => cell.classList.remove(FLASH_UP, FLASH_DOWN), FLASH_MS);
    // Нова ціна прийшла раніше, ніж минуло 600 мс, або рядок зник — таймер прибираємо.
    return () => clearTimeout(timer);
  }, [price]);

  if (!ticker) return null;

  const change = Number(ticker.change24h);
  const changeColor = change > 0 ? "text-(--accent)" : change < 0 ? "text-red-400" : "text-foreground/60";
  const [base, quote] = symbol.split("-");
  // Графік є лише для відомих пар — для інших рядок без посилання.
  const href = isChartSymbol(symbol) ? `/pair/${symbol}` : undefined;

  const name = (
    <>
      <span className="font-semibold">{base}</span>
      {quote && <span className="text-foreground/50"> / {quote}</span>}
    </>
  );

  // Клавіатура: Tab на назву пари + Enter (це звичайне посилання).
  // Мишка: клік будь-де в рядку. Клік по самому посиланню обробляє <Link>, тому тут його пропускаємо.
  function handleRowClick(e: MouseEvent<HTMLTableRowElement>) {
    if (!href || (e.target as HTMLElement).closest("a")) return;
    router.push(href);
  }

  return (
    <tr
      onClick={handleRowClick}
      className={`border-b border-foreground/5 transition-colors last:border-0 hover:bg-foreground/5 ${href ? "cursor-pointer" : ""}`}
    >
      <td className="px-3 py-3 sm:px-4">
        {href ? (
          <Link
            href={href}
            title={`Open the ${base} chart`}
            className="rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
          >
            {name}
          </Link>
        ) : (
          name
        )}
      </td>
      <td
        ref={priceCellRef}
        className="px-3 py-3 text-right font-mono tabular-nums transition-colors duration-300 sm:px-4"
      >
        {formatPrice(ticker.price)}
      </td>
      <td className={`px-3 py-3 text-right font-mono tabular-nums sm:px-4 ${changeColor}`}>
        {formatChange(ticker.change24h)}
      </td>
      <td className={`px-3 py-3 text-right font-mono tabular-nums text-foreground/70 sm:px-4 ${VOLUME_CELL}`}>
        {formatVolume(ticker.volume24h)}
      </td>
    </tr>
  );
});
