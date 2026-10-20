"use client";

import { useEffect } from "react";
import { startMockStream } from "./mockStream";
import type { ServerMessage } from "./protocol";
import { usePriceStore } from "./store";

export const WS_URL = process.env.NEXT_PUBLIC_WS_URL;
export const IS_MOCK = !WS_URL;

const MIN_DELAY_MS = 1_000;
const MAX_DELAY_MS = 30_000;
// Після стількох невдалих спроб поспіль показуємо 🔴 (але пробувати не перестаємо).
const OFFLINE_AFTER_ATTEMPTS = 3;

function parseMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== "string") return null;
  try {
    const msg = JSON.parse(raw) as ServerMessage;
    if (msg.type === "snapshot" || msg.type === "update") {
      return Array.isArray(msg.data) ? msg : null;
    }
    return msg.type === "status" ? msg : null;
  } catch {
    return null;
  }
}

/**
 * Підключається до ws-server (або до мока, якщо NEXT_PUBLIC_WS_URL не задано)
 * і пише дані в стор. Повертає статус з'єднання.
 */
export function usePriceStream() {
  useEffect(() => {
    const { applySnapshot, applyUpdate, setStatus } = usePriceStore.getState();

    const handle = (msg: ServerMessage) => {
      if (msg.type === "snapshot") applySnapshot(msg.data);
      else if (msg.type === "update") applyUpdate(msg.data);
      // Сервер живий, але втратив біржу — дані не оновлюються, показуємо 🟡.
      else setStatus(msg.upstream === "up" ? "online" : "reconnecting");
    };

    if (!WS_URL) {
      setStatus("online");
      return startMockStream(handle);
    }
    const url = WS_URL;

    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;
    let disposed = false;

    const connect = () => {
      const socket = new WebSocket(url);
      ws = socket;

      socket.onopen = () => {
        attempt = 0;
        setStatus("online");
      };
      socket.onmessage = (e) => {
        const msg = parseMessage(e.data);
        if (msg) handle(msg);
      };
      // Після error завжди приходить close, тому reconnect — лише тут.
      socket.onclose = () => {
        if (!disposed) scheduleReconnect();
      };
    };

    // Exponential backoff: 1 с, 2 с, 4 с … до 30 с.
    const scheduleReconnect = () => {
      attempt += 1;
      setStatus(attempt >= OFFLINE_AFTER_ATTEMPTS ? "offline" : "reconnecting");
      const delay = Math.min(MIN_DELAY_MS * 2 ** (attempt - 1), MAX_DELAY_MS);
      reconnectTimer = setTimeout(connect, delay);
    };

    setStatus("reconnecting");
    connect();

    // Cleanup: у Strict Mode ефект запускається двічі — перше з'єднання
    // закривається тут, і reconnect не запускається (disposed = true).
    return () => {
      disposed = true;
      clearTimeout(reconnectTimer);
      const socket = ws;
      if (!socket) return;
      socket.onmessage = null;
      socket.onclose = null;
      if (socket.readyState === WebSocket.CONNECTING) {
        // Закрити до встановлення з'єднання = помилка в консолі. Закриваємо одразу після open.
        socket.onopen = () => socket.close();
      } else {
        socket.onopen = null;
        socket.close();
      }
    };
  }, []);

  return usePriceStore((s) => s.status);
}
