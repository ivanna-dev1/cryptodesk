"use client";

import { ConnectionIndicator } from "./ConnectionIndicator";
import { MarketTable, MarketTableSkeleton } from "./MarketTable";
import { usePriceStore } from "./store";
import { IS_MOCK, usePriceStream, WS_URL } from "./usePriceStream";

// Індикатор з'єднання — тут, на сторінці Ринок, а не в шапці:
// інакше WebSocket був би відкритий і на інших сторінках.
export function Market() {
  const status = usePriceStream();
  // Селектор повертає boolean — стабільне значення, зайвих рендерів нема.
  const hasData = usePriceStore((s) => s.symbols.length > 0);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Ринок</h1>
          <p className="text-sm text-foreground/60">
            Живі ціни криптовалют до USD. Оновлення — до 2 разів на секунду.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {IS_MOCK && (
            <span className="rounded-full bg-yellow-500/15 px-3 py-1 text-xs text-yellow-300">
              фейкові дані
            </span>
          )}
          <ConnectionIndicator status={status} />
        </div>
      </div>

      {hasData ? (
        <>
          {status !== "online" && <StaleNotice offline={status === "offline"} />}
          <MarketTable />
        </>
      ) : status === "offline" ? (
        <ServerUnavailable />
      ) : (
        <MarketTableSkeleton />
      )}
    </section>
  );
}

/** Дані вже є, але зв'язок втрачено: таблицю лишаємо, попереджаємо про застарілі ціни. */
function StaleNotice({ offline }: { offline: boolean }) {
  return (
    <p className="rounded-[10px] border border-yellow-500/30 bg-yellow-500/10 px-4 py-2 text-sm text-yellow-200">
      {offline
        ? "Сервер цін недоступний. Показуємо останні отримані ціни."
        : "Зв'язок перервано, перепідключаємось. Ціни можуть бути неактуальні."}
    </p>
  );
}

/** Жодного snapshot і кілька невдалих спроб поспіль — сервер, найімовірніше, не запущений. */
function ServerUnavailable() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[10px] bg-(--card) px-6 py-12 text-center">
      <p className="text-lg font-semibold">Сервер цін недоступний</p>
      <p className="max-w-md text-sm text-foreground/60">
        Не вдається підключитися до <code className="text-foreground/80">{WS_URL}</code>. Перевірте,
        що ws-server запущений (<code className="text-foreground/80">npm run dev:ws</code>).
      </p>
      <p className="text-sm text-foreground/60">Пробуємо підключитися знову автоматично.</p>
    </div>
  );
}
