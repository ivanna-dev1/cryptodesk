"use client";

import { sepolia } from "wagmi/chains";
import { useBalance, useConnection, useDisconnect, useSwitchChain } from "wagmi";
import { errorText, formatEth, shortAddress } from "./format";

// useConnection оновлюється сам, коли в MetaMask змінюють акаунт чи мережу
// (wagmi слухає події accountsChanged / chainChanged) — нічого додатково не треба.
export function AccountInfo() {
  const { address, chain, chainId } = useConnection();
  const { mutate: disconnect } = useDisconnect();
  // chain — undefined, якщо мережі нема в нашому конфігу (тобто це не Sepolia).
  const isSepolia = chainId === sepolia.id;

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 rounded border border-foreground/10 p-4">
        <dt className="text-foreground/60">Адреса</dt>
        <dd className="font-mono" title={address}>
          {address ? shortAddress(address) : "—"}
        </dd>

        <dt className="text-foreground/60">Мережа</dt>
        <dd>{chain?.name ?? `Невідома мережа (chainId ${chainId})`}</dd>

        <dt className="text-foreground/60">Баланс</dt>
        <dd>{isSepolia && address ? <Balance address={address} /> : "—"}</dd>
      </dl>

      {!isSepolia && <SwitchToSepolia />}

      <button
        type="button"
        className="self-start rounded border border-foreground/20 px-4 py-2 hover:bg-foreground/5"
        onClick={() => disconnect()}
      >
        Відключити
      </button>
    </div>
  );
}

function Balance({ address }: { address: `0x${string}` }) {
  const { data, isPending, error } = useBalance({ address, chainId: sepolia.id });

  if (isPending) return <span className="text-foreground/60">Завантаження…</span>;
  if (error) return <span className="text-red-600">{errorText(error)}</span>;
  return (
    <span className="font-mono">
      {formatEth(data.value)} {data.symbol}
    </span>
  );
}

function SwitchToSepolia() {
  const { mutate: switchChain, isPending, error } = useSwitchChain();

  return (
    <div className="flex flex-col items-start gap-2 rounded border border-yellow-500/40 bg-yellow-500/10 p-4">
      <p>Гаманець підключено до іншої мережі. Цей застосунок працює лише з тестовою мережею Sepolia.</p>
      <button
        type="button"
        className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-50"
        disabled={isPending}
        onClick={() => switchChain({ chainId: sepolia.id })}
      >
        {isPending ? "Перемикаємо…" : "Перемкнути на Sepolia"}
      </button>
      {error && <p className="text-sm text-red-600">{errorText(error)}</p>}
    </div>
  );
}
