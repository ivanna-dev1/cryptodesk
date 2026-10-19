// Тестовий клієнт: підключається до ws-server і виводить повідомлення.
// Запуск (з папки ws-server): npx tsx scripts/test-client.ts
//                            npx tsx scripts/test-client.ts --bad-origin  (перевірка: сервер має відмовити)
import WebSocket from "ws";
import type { ServerMessage } from "../src/protocol.js";

const url = `ws://localhost:${process.env.WS_PORT || 8080}`;
// Сервер приймає лише дозволені Origin. Браузер шле його сам, тут — вручну.
const origin = process.argv.includes("--bad-origin") ? "http://evil.example" : "http://localhost:3000";

console.log(`connecting to ${url} (origin ${origin})`);
const socket = new WebSocket(url, { origin });
let lastUpdate = 0;

socket.on("open", () => console.log("connected"));

socket.on("message", (raw) => {
  const msg = JSON.parse(raw.toString()) as ServerMessage;
  const now = Date.now();
  const time = new Date(now).toISOString().slice(11, 23);

  if (msg.type === "status") {
    console.log(`${time} status: upstream ${msg.upstream}`);
    return;
  }

  let gap = "";
  if (msg.type === "update") {
    gap = lastUpdate ? ` +${now - lastUpdate} ms` : "";
    lastUpdate = now;
  }
  const tickers = msg.data.map((t) => `${t.symbol} ${t.price} (${t.change24h}%)`).join(", ");
  console.log(`${time} ${msg.type}${gap} [${msg.data.length}]: ${tickers}`);
});

socket.on("unexpected-response", (_req, res) => {
  console.error(`server rejected connection: HTTP ${res.statusCode}`);
  process.exit(1);
});

socket.on("error", (err) => console.error(`error: ${err.message}`));
socket.on("close", (code) => {
  console.log(`closed (${code})`);
  process.exit(0);
});
