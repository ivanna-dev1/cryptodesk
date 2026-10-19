// Налаштування з env. Дефолти в коді — щоб сервер працював і без .env (напр. у worktree).
const DEFAULT_ORIGINS = "http://localhost:3000,http://localhost:3001,http://localhost:3002";

export const PORT = Number(process.env.WS_PORT || 8080);

export const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Як часто шлемо клієнтам update зі зміненими парами (throttle).
export const FLUSH_INTERVAL_MS = 500;

// Як часто перевіряємо, чи живі клієнти (ping / pong).
export const HEARTBEAT_INTERVAL_MS = 30_000;
