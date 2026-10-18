// Каркас (фаза 0): сервер лише стартує і приймає з'єднання.
// Біржа, кеш, snapshot, throttle, heartbeat — фаза 1, асистент А.
import { WebSocketServer } from "ws";

const port = Number(process.env.WS_PORT ?? 8080);

const wss = new WebSocketServer({ port });

wss.on("listening", () => {
  console.log(`ws-server: ws://localhost:${port}`);
});

wss.on("connection", (socket) => {
  console.log("client connected");
  socket.on("close", () => console.log("client disconnected"));
});

function shutdown() {
  wss.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
