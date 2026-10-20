"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { WagmiProvider } from "wagmi";
import { config } from "@/lib/wagmi";

export function Providers({ children }: { children: React.ReactNode }) {
  // useState — один QueryClient на весь час життя вкладки.
  const [queryClient] = useState(() => new QueryClient());

  // wagmi працює поверх TanStack Query: баланс і т. п. — це запити в його кеші.
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
