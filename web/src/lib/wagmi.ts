import { http, createConfig } from "wagmi";
import { sepolia } from "wagmi/chains";
import { injected } from "wagmi/connectors";

// Лише тестова мережа Sepolia. Реальних грошей (mainnet) у проєкті нема.
export const config = createConfig({
  chains: [sepolia],
  // injected = гаманець, який браузерне розширення кладе у window.ethereum (MetaMask).
  connectors: [injected()],
  // Без автопошуку інших гаманців (EIP-6963): одна кнопка — один конектор.
  multiInjectedProviderDiscovery: false,
  // Next.js рендерить сторінку на сервері, де гаманця нема.
  // ssr: true — wagmi відновлює підключення лише після гідратації, тож HTML сервера і клієнта збігаються.
  ssr: true,
  transports: {
    [sepolia.id]: http(),
  },
});

// Реєстрація конфігу: хуки wagmi знають, що мережа лише одна — Sepolia (точніші типи).
declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
