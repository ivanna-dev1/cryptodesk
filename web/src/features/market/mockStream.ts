// Фейкове джерело цін. Вмикається, коли NEXT_PUBLIC_WS_URL не задано.
// Шле повідомлення за тим самим протоколом, що й ws-server:
// snapshot одразу, потім update зі зміненими парами кожні 500 мс.
import type { ServerMessage, Ticker } from "./protocol";

const UPDATE_INTERVAL_MS = 500;

type MockPair = {
  symbol: string;
  price: number;
  open24h: number;
  volume24h: number;
  decimals: number;
};

// Ті самі 8 пар, що й у ws-server — для кожної є сторінка з графіком.
const INITIAL: Omit<MockPair, "open24h">[] = [
  { symbol: "BTC-USD", price: 67250, volume24h: 12450, decimals: 2 },
  { symbol: "ETH-USD", price: 3480, volume24h: 158200, decimals: 2 },
  { symbol: "SOL-USD", price: 172.4, volume24h: 2310000, decimals: 2 },
  { symbol: "XRP-USD", price: 0.5231, volume24h: 98500000, decimals: 4 },
  { symbol: "ADA-USD", price: 0.4587, volume24h: 61200000, decimals: 4 },
  { symbol: "DOGE-USD", price: 0.1624, volume24h: 412000000, decimals: 5 },
  { symbol: "LTC-USD", price: 71.35, volume24h: 412000, decimals: 2 },
  { symbol: "AVAX-USD", price: 36.18, volume24h: 1840000, decimals: 2 },
];

function toTicker(p: MockPair): Ticker {
  const change = ((p.price - p.open24h) / p.open24h) * 100;
  return {
    symbol: p.symbol,
    price: p.price.toFixed(p.decimals),
    change24h: change.toFixed(2),
    volume24h: p.volume24h.toFixed(2),
    ts: Date.now(),
  };
}

// Випадкове блукання ціни: крок до ±0.15%.
function step(p: MockPair) {
  p.price *= 1 + (Math.random() - 0.5) * 0.003;
  p.volume24h += Math.random() * p.volume24h * 0.0005;
}

/** Запускає фейковий потік. Повертає функцію зупинки (для cleanup у useEffect). */
export function startMockStream(onMessage: (msg: ServerMessage) => void): () => void {
  // open24h трохи відрізняється від ціни, щоб зміна за 24 год була різною.
  const pairs: MockPair[] = INITIAL.map((p) => ({
    ...p,
    open24h: p.price * (1 + (Math.random() - 0.5) * 0.08),
  }));

  onMessage({ type: "snapshot", data: pairs.map(toTicker) });

  const timer = setInterval(() => {
    // Як справжній сервер: в update — лише ті пари, що змінились.
    const changed = pairs.filter(() => Math.random() < 0.5);
    changed.forEach(step);
    onMessage({ type: "update", data: changed.map(toTicker) });
  }, UPDATE_INTERVAL_MS);

  return () => clearInterval(timer);
}
