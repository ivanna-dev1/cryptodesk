# CryptoDesk

A crypto dashboard. It shows live prices through its own WebSocket server. It also connects a MetaMask wallet on the Ethereum Sepolia test network.

![Market](docs/screenshots/market.png)

## Features

**Market (`/`)**

- A table of 8 pairs in USD: price, 24h change, 24h volume.
- Prices update live, up to 2 times per second. When a price goes up, the cell flashes green. When it goes down, it flashes red.
- Connection indicator: 🟢 online / 🟡 reconnecting / 🔴 offline.
- States: loading (before the first snapshot), "server unavailable", a warning when prices may be old.
- Without `NEXT_PUBLIC_WS_URL` it uses demo data (the same protocol as the server).
- The table works on phones: the volume column is hidden on small screens.

**Wallet (`/wallet`)**

- Connect MetaMask (a custom button built with wagmi hooks).
- Address, network, ETH balance.
- Wrong network → a "Switch to Sepolia" button. No MetaMask → a hint.

<p>
  <img src="docs/screenshots/market-mobile.png" alt="Market on a phone" width="260">
  &nbsp;
  <img src="docs/screenshots/server-unavailable.png" alt="Server unavailable state" width="520">
</p>

## Architecture

```
┌───────────────────┐   WebSocket   ┌──────────────────┐   WebSocket   ┌────────────────────┐
│ Public exchange   │ ────────────► │ ws-server (Node) │ ────────────► │ Browser (Next.js)  │
│ (prices, no key)  │  1 connection │ cache + throttle │   N clients   │ Zustand + React    │
└───────────────────┘               └──────────────────┘               └────────────────────┘
                                                                                    │
                                                                                    ▼
                                                              MetaMask ◄──► Sepolia (testnet)
```

- **The browser does not talk to the exchange.** There is one exchange connection for all clients. The server sends fewer updates: a client gets about 2 messages per second, not dozens. The server uses its own data format, so a new exchange does not change the frontend.
- **A separate ws-server**, because WebSocket needs a long-running process. Serverless functions cannot keep it open.
- **The wallet lives only in the browser.** The server never sees keys. MetaMask signs everything. There is no login and no database: the wallet is the account, and the balance comes from the blockchain.

### ws-server (`ws-server/`)

1. Connects to **Coinbase Exchange** (`wss://ws-feed.exchange.coinbase.com`, `ticker` channel). It subscribes right after connecting.
2. Turns the exchange ticker into its own `Ticker` format and saves it in a cache `Map<symbol, Ticker>`. `change24h = (price − open_24h) / open_24h × 100`.
3. Sends a `snapshot` to each new client right away. Every 500 ms it sends an `update` with only the changed pairs.
4. Heartbeat ping / pong: closes dead connections.
5. Exchange goes down → sends `status: down` to clients and reconnects with exponential backoff (1 s … 30 s).
6. Accepts connections only from allowed `Origin` values.

Protocol (`ws-server/src/protocol.ts`, copy in `web/src/features/market/protocol.ts`):

```ts
type ServerMessage =
  | { type: "snapshot"; data: Ticker[] } // right after connecting
  | { type: "update"; data: Ticker[] }   // only changed pairs, about every 500 ms
  | { type: "status"; upstream: "up" | "down" };

type Ticker = {
  symbol: string;    // "BTC-USD"
  price: string;     // a string, not a number: no float errors with money
  change24h: string; // "%"
  volume24h: string;
  ts: number;        // exchange time (ms)
};
```

### Frontend (`web/`)

- **`usePriceStream()`** — WebSocket inside `useEffect`, closed in cleanup (no double connections in Strict Mode), reconnects with backoff.
- **Zustand store**: `symbols` (changes only on snapshot), `prices`, `status`.
- **The table subscribes only to `symbols`.** Each row (`React.memo`) subscribes only to its own pair. When the BTC price changes, only the BTC row re-renders.
- Prices in the store are strings. Formatting uses `Intl.NumberFormat`.
- **Wallet**: wagmi + viem, config with Sepolia only, `ssr: true`, `injected` connector.

### Structure

```
cryptodesk/
├── web/         # Next.js (App Router, TypeScript, Tailwind)
│   └── src/features/{market,wallet}/
├── ws-server/   # Node.js + TypeScript + ws
│   └── scripts/ # check-exchange.ts, test-client.ts
└── package.json # npm run dev starts both parts (concurrently)
```

## Tech stack

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Zustand 5, wagmi 3 + viem, TanStack Query, Node.js + `ws`, `tsx`, `concurrently`.

## Getting started

You need Node.js 20+. For the wallet you also need the MetaMask extension.

```bash
npm run setup   # installs packages in the root, web/ and ws-server/
```

Create `web/.env.local` (without it, the Market uses demo data):

```
NEXT_PUBLIC_WS_URL=ws://localhost:8080
```

```bash
npm run dev     # web: http://localhost:3000, ws-server: ws://localhost:8080
```

To start one part only: `npm run dev:web`, `npm run dev:ws`.

### Environment variables

| Variable | Where | Default | What it does |
|---|---|---|---|
| `WS_PORT` | ws-server | `8080` | WebSocket server port |
| `ALLOWED_ORIGINS` | ws-server | `http://localhost:3000,http://localhost:3001,http://localhost:3002` | allowed `Origin` values, comma-separated |
| `NEXT_PUBLIC_WS_URL` | `web/.env.local` | not set → demo data | ws-server address |

See the example in `.env.example`.

### Checks

```bash
npm run typecheck                          # tsc --noEmit in web/ and ws-server/
npm run lint                               # ESLint in web/
npm --prefix ws-server run check-exchange  # 5 messages from the exchange (or `... -- kraken`)
```

Test client (run from `ws-server/`, the server must be running):

```bash
npx tsx scripts/test-client.ts               # snapshot, then update about 2 times per second
npx tsx scripts/test-client.ts --bad-origin  # wrong Origin: the server must refuse
```

## Data source

A public exchange WebSocket, no API key. Checked on 19 Oct 2026:

- **Coinbase Exchange** (main): `wss://ws-feed.exchange.coinbase.com`, `ticker` channel — ✅ works.
- **Kraken** (backup): `wss://ws.kraken.com/v2`, `ticker` channel — ✅ works.

## Not included (on purpose)

- No login, no database, no real money, no mainnet. This is a learning project about real-time data and Web3.
- No deployment. The demo runs locally.
