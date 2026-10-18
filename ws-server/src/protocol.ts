// Протокол ws-server → браузер.
// 🔒 Після фази 0 змінює лише координаторка — одразу тут і у web/src/features/market/protocol.ts.

export type Ticker = {
  symbol: string; // "BTC-USD"
  price: string; // рядок, не number — гроші без помилок float
  change24h: string; // "%"
  volume24h: string;
  ts: number; // час біржі (мс)
};

export type ServerMessage =
  | { type: "snapshot"; data: Ticker[] } // одразу після підключення
  | { type: "update"; data: Ticker[] } // лише змінені, раз на ~500 мс
  | { type: "status"; upstream: "up" | "down" };
