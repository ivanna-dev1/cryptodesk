import { create } from "zustand";
import type { Ticker } from "./protocol";

export type ConnectionStatus = "online" | "reconnecting" | "offline";

type PriceStore = {
  symbols: string[]; // список пар — змінюється лише при snapshot
  prices: Record<string, Ticker>; // ціни — оновлюються часто
  status: ConnectionStatus;
  applySnapshot: (tickers: Ticker[]) => void;
  applyUpdate: (tickers: Ticker[]) => void;
  setStatus: (status: ConnectionStatus) => void;
};

export const usePriceStore = create<PriceStore>()((set) => ({
  symbols: [],
  prices: {},
  status: "reconnecting",

  applySnapshot: (tickers) =>
    set({
      symbols: tickers.map((t) => t.symbol),
      prices: Object.fromEntries(tickers.map((t) => [t.symbol, t])),
    }),

  // Новий об'єкт prices, але незмінені Ticker — ті самі посилання.
  // Тому рядки незмінених пар не перерендерюються.
  applyUpdate: (tickers) => {
    if (tickers.length === 0) return;
    set((s) => {
      const prices = { ...s.prices };
      for (const t of tickers) prices[t.symbol] = t;
      return { prices };
    });
  },

  setStatus: (status) => set({ status }),
}));
