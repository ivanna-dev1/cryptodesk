"use client";

import { useConnect, useConnection, useConnectors } from "wagmi";
import { AccountInfo } from "./AccountInfo";
import { errorText } from "./format";
import { useHasInjectedWallet } from "./useHasInjectedWallet";

// Гаманець існує лише в браузері, тому весь блок — клієнтський
// і нічого «гаманцевого» не рендериться до гідратації.
export function Wallet() {
  const hasWallet = useHasInjectedWallet();
  const connection = useConnection();

  if (hasWallet === null) {
    return <p className="text-foreground/60">Завантаження…</p>;
  }
  if (connection.status === "connected") {
    return <AccountInfo />;
  }
  if (!hasWallet) {
    return <NoWalletHint />;
  }
  return <ConnectButton reconnecting={connection.status === "reconnecting"} />;
}

function ConnectButton({ reconnecting }: { reconnecting: boolean }) {
  const { mutate: connect, isPending, error } = useConnect();
  const [connector] = useConnectors();
  const busy = isPending || reconnecting;

  return (
    <div className="flex flex-col items-start gap-3">
      <button
        type="button"
        className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-50"
        disabled={busy || !connector}
        onClick={() => connector && connect({ connector })}
      >
        {busy ? "Підключення…" : "Підключити MetaMask"}
      </button>
      {isPending && (
        <p className="text-sm text-foreground/60">Підтвердьте запит у вікні MetaMask.</p>
      )}
      {error && <p className="text-sm text-red-600">{errorText(error)}</p>}
    </div>
  );
}

function NoWalletHint() {
  return (
    <div className="flex flex-col gap-2 rounded border border-foreground/10 p-4">
      <p className="font-medium">MetaMask не знайдено</p>
      <p className="text-sm text-foreground/70">
        Встановіть розширення MetaMask для браузера з{" "}
        <a
          href="https://metamask.io/download/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          metamask.io/download
        </a>{" "}
        і оновіть цю сторінку.
      </p>
    </div>
  );
}
