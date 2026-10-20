# CryptoDesk

Криптодашборд: живі ціни через власний WebSocket-сервер і гаманець MetaMask у тестовій мережі Ethereum Sepolia.

![Ринок](docs/screenshots/market.png)

## Що вміє

**Ринок (`/`)**

- Таблиця 8 пар до USD: ціна, зміна за 24 год, обсяг за 24 год.
- Ціни оновлюються наживо, до 2 разів на секунду. Ріст ціни підсвічується зеленим, падіння — червоним.
- Індикатор з'єднання: 🟢 онлайн / 🟡 перепідключення / 🔴 офлайн.
- Стани: завантаження (до першого snapshot), «сервер недоступний», попередження про застарілі ціни.
- Без `NEXT_PUBLIC_WS_URL` працює на фейкових даних (той самий протокол, що й у сервера).
- Адаптивна таблиця: на телефоні колонка обсягу ховається.

**Гаманець (`/wallet`)**

- Підключення MetaMask (своя кнопка на хуках wagmi).
- Адреса, мережа, баланс ETH.
- Не та мережа → кнопка «Перемкнути на Sepolia». MetaMask не встановлено → підказка.

<p>
  <img src="docs/screenshots/market-mobile.png" alt="Ринок на телефоні" width="260">
  &nbsp;
  <img src="docs/screenshots/server-unavailable.png" alt="Стан «сервер недоступний»" width="520">
</p>

## Архітектура

```
┌───────────────────┐   WebSocket   ┌──────────────────┐   WebSocket   ┌────────────────────┐
│ Публічна біржа    │ ────────────► │ ws-server (Node) │ ────────────► │ Браузер (Next.js)  │
│ (ціни, без ключа) │   1 з'єднання │ кеш + throttle   │  N клієнтів   │ Zustand + React    │
└───────────────────┘               └──────────────────┘               └────────────────────┘
                                                                                    │
                                                                                    ▼
                                                              MetaMask ◄──► Sepolia (testnet)
```

- **Браузер не ходить на біржу напряму.** Одне з'єднання з біржею на всіх клієнтів. Сервер проріджує оновлення: клієнт отримує ~2 пакети на секунду, а не десятки. Свій формат даних: зміна біржі не зачіпає фронтенд.
- **Окремий ws-server**, бо WebSocket потрібен постійний процес (serverless-функції його не тримають).
- **Гаманець — лише в браузері.** Сервер не бачить ключів, підпис робить MetaMask. Логіна і БД нема: акаунт — це гаманець, баланс — з блокчейну.

### ws-server (`ws-server/`)

1. Підключається до **Coinbase Exchange** (`wss://ws-feed.exchange.coinbase.com`, канал `ticker`). Підписка — одразу після підключення.
2. Нормалізує тікер біржі у свій формат `Ticker`, кладе в кеш `Map<symbol, Ticker>`. `change24h = (price − open_24h) / open_24h × 100`.
3. Новому клієнту одразу шле `snapshot`. Раз на 500 мс — `update` лише зі зміненими парами.
4. Heartbeat ping / pong: мертві з'єднання закриває.
5. Біржа відпала → `status: down` клієнтам і перепідключення з exponential backoff (1 с … 30 с).
6. Приймає з'єднання лише з дозволених `Origin`.

Протокол (`ws-server/src/protocol.ts`, копія — `web/src/features/market/protocol.ts`):

```ts
type ServerMessage =
  | { type: "snapshot"; data: Ticker[] } // одразу після підключення
  | { type: "update"; data: Ticker[] }   // лише змінені, раз на ~500 мс
  | { type: "status"; upstream: "up" | "down" };

type Ticker = {
  symbol: string;    // "BTC-USD"
  price: string;     // рядок, не number — гроші без помилок float
  change24h: string; // "%"
  volume24h: string;
  ts: number;        // час біржі (мс)
};
```

### Фронтенд (`web/`)

- **`usePriceStream()`** — WebSocket у `useEffect`, закриття в cleanup (без подвійних з'єднань у Strict Mode), перепідключення з backoff.
- **Zustand-стор**: `symbols` (змінюється лише при snapshot), `prices`, `status`.
- **Таблиця підписана лише на `symbols`**, кожен рядок (`React.memo`) — лише на свою пару. Змінилась ціна BTC — перерендериться лише рядок BTC.
- Ціни в сторі — рядки. Форматування — `Intl.NumberFormat`.
- **Гаманець**: wagmi + viem, конфіг лише з Sepolia, `ssr: true`, конектор `injected`.

### Структура

```
cryptodesk/
├── web/         # Next.js (App Router, TypeScript, Tailwind)
│   └── src/features/{market,wallet}/
├── ws-server/   # Node.js + TypeScript + ws
│   └── scripts/ # check-exchange.ts, test-client.ts
└── package.json # npm run dev запускає обидві частини (concurrently)
```

## Технології

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Zustand 5, wagmi 3 + viem, TanStack Query, Node.js + `ws`, `tsx`, `concurrently`.

## Запуск

Потрібно: Node.js 20+, для гаманця — розширення MetaMask.

```bash
npm run setup   # залежності в корені, web/ і ws-server/
```

Створіть `web/.env.local` (без нього Ринок працює на фейкових даних):

```
NEXT_PUBLIC_WS_URL=ws://localhost:8080
```

```bash
npm run dev     # web: http://localhost:3000, ws-server: ws://localhost:8080
```

Окремо: `npm run dev:web`, `npm run dev:ws`.

### Змінні середовища

| Змінна | Де | Дефолт | Для чого |
|---|---|---|---|
| `WS_PORT` | ws-server | `8080` | порт WebSocket-сервера |
| `ALLOWED_ORIGINS` | ws-server | `http://localhost:3000,http://localhost:3001,http://localhost:3002` | дозволені `Origin` через кому |
| `NEXT_PUBLIC_WS_URL` | `web/.env.local` | не задано → фейкові дані | адреса ws-server |

Приклад — у `.env.example`.

### Перевірки

```bash
npm run typecheck                          # tsc --noEmit у web/ і ws-server/
npm run lint                               # ESLint у web/
npm --prefix ws-server run check-exchange  # 5 повідомлень з біржі (або `... -- kraken`)
```

Тестовий клієнт (з папки `ws-server/`, сервер має бути запущений):

```bash
npx tsx scripts/test-client.ts               # snapshot, потім update ~2 рази на секунду
npx tsx scripts/test-client.ts --bad-origin  # чужий Origin — сервер має відмовити
```

## Джерело даних

Публічний WebSocket біржі, без ключа. Перевірено 19.10.2026:

- **Coinbase Exchange** (основне): `wss://ws-feed.exchange.coinbase.com`, канал `ticker` — ✅ працює.
- **Kraken** (запасне): `wss://ws.kraken.com/v2`, канал `ticker` — ✅ працює.

## Чого свідомо нема

- Логіна, БД, реальних грошей і mainnet — це навчальний проєкт про real-time дані та Web3.
- Деплою — демо локально.
