# CryptoDesk

Криптодашборд: живі ціни через власний WebSocket-сервер і гаманець MetaMask у тестовій мережі Sepolia.

> Чернетка (фаза 0: каркас). Повний опис — після етапу полірування.

## Структура

```
cryptodesk/
├── web/         # Next.js (App Router, TypeScript, Tailwind)
├── ws-server/   # Node.js + TypeScript + ws
└── package.json # npm run dev запускає обидві частини
```

## Запуск

```bash
npm install   # ставить залежності в корені, web/ і ws-server/
npm run dev   # web: http://localhost:3000, ws-server: ws://localhost:8080
```

Окремо: `npm run dev:web`, `npm run dev:ws`.

Змінні середовища — у `.env.example`. Для живих цін у браузері створіть `web/.env.local`:

```
NEXT_PUBLIC_WS_URL=ws://localhost:8080
```

## Джерело даних

Публічний WebSocket біржі, без ключа. Перевірено 19.10.2026:

- **Coinbase Exchange** (основне): `wss://ws-feed.exchange.coinbase.com`, канал `ticker` — ✅ працює.
- **Kraken** (запасне): `wss://ws.kraken.com/v2`, канал `ticker` — ✅ працює.

Перевірка: `npm --prefix ws-server run check-exchange` (або `... -- kraken`).
