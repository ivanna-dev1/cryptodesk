"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Чи встановлено MetaMask (є window.ethereum).
 * null — ще не знаємо: на сервері й під час гідратації вікна браузера нема.
 * useSyncExternalStore віддає серверне значення під час гідратації, а потім
 * клієнтське — тож HTML сервера і першого рендеру клієнта збігаються (нема hydration-помилки).
 */
export function useHasInjectedWallet(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => "ethereum" in window,
    () => null,
  );
}
