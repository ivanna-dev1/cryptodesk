"use client";

import { useEffect, useState, type FormEvent } from "react";
import { sepolia } from "wagmi/chains";
import { useBalance, useSendTransaction, useWaitForTransactionReceipt } from "wagmi";
import { errorText, shortAddress } from "./format";
import { validateSend } from "./validate";

type TxStatus = "idle" | "sending" | "pending" | "confirmed" | "failed";

const inputClass =
  "w-full rounded border border-foreground/20 bg-transparent px-3 py-2 font-mono text-sm outline-none focus:border-foreground/50";

// Відправка тестового ETH у Sepolia.
// useSendTransaction — MetaMask підписує і відправляє транзакцію, повертає hash.
// useWaitForTransactionReceipt — чекаємо, поки транзакція потрапить у блок (receipt).
export function SendEth({ address }: { address: `0x${string}` }) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");

  // Той самий запит, що й у блоці Balance: кеш TanStack Query спільний, зайвого запиту нема.
  const balance = useBalance({ address, chainId: sepolia.id });
  const send = useSendTransaction();
  const receipt = useWaitForTransactionReceipt({ hash: send.data, chainId: sepolia.id });

  const status = txStatus(send, receipt);
  const busy = status === "sending" || status === "pending";
  const check = validateSend(to, amount, balance.data?.value);

  // Транзакція в блоці → баланс змінився, оновлюємо його.
  const { refetch: refetchBalance } = balance;
  useEffect(() => {
    if (receipt.data) refetchBalance();
  }, [receipt.data, refetchBalance]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!check.input || busy) return;
    send.mutate({ to: check.input.to, value: check.input.value, chainId: sepolia.id });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-3 rounded border border-foreground/10 p-4"
      noValidate
    >
      <h2 className="text-lg font-semibold">Send test ETH</h2>

      <label className="flex flex-col gap-1">
        <span className="text-sm text-foreground/60">To address</span>
        <input
          className={inputClass}
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder="0x…"
          autoComplete="off"
          spellCheck={false}
          disabled={busy}
        />
        {/* Помилку показуємо лише коли користувач щось ввів — не лякаємо порожньою формою. */}
        {to && check.toError && <span className="text-sm text-red-600">{check.toError}</span>}
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm text-foreground/60">Amount (ETH)</span>
        <input
          className={inputClass}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.01"
          inputMode="decimal"
          autoComplete="off"
          disabled={busy}
        />
        {amount && check.amountError && (
          <span className="text-sm text-red-600">{check.amountError}</span>
        )}
      </label>

      {balance.data?.value === BigInt(0) && (
        <p className="text-sm text-foreground/60">
          Your balance is 0. Get free test ETH from a{" "}
          <a
            href="https://cloud.google.com/application/web3/faucet/ethereum/sepolia"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Sepolia faucet
          </a>
          .
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-50"
          disabled={!check.input || busy}
        >
          {busy ? "Sending…" : "Send"}
        </button>
        {(status === "confirmed" || status === "failed") && (
          <button
            type="button"
            className="rounded border border-foreground/20 px-4 py-2 hover:bg-foreground/5"
            onClick={() => send.reset()}
          >
            Clear status
          </button>
        )}
      </div>

      <TxStatusView
        status={status}
        hash={send.data}
        blockNumber={receipt.data?.blockNumber}
        error={send.error ?? receipt.error}
      />
    </form>
  );
}

/**
 * Один статус із двох хуків:
 * sending   — чекаємо підпис у MetaMask і відправку в мережу;
 * pending   — hash є, чекаємо блок;
 * confirmed — receipt зі status "success";
 * failed    — відхилено, помилка або receipt зі status "reverted".
 */
function txStatus(
  send: { isPending: boolean; error: Error | null; data?: `0x${string}` },
  receipt: { error: Error | null; data?: { status: "success" | "reverted" } },
): TxStatus {
  if (send.isPending) return "sending";
  if (send.error) return "failed";
  if (!send.data) return "idle";
  if (receipt.error) return "failed";
  if (receipt.data) return receipt.data.status === "success" ? "confirmed" : "failed";
  return "pending";
}

function TxStatusView({
  status,
  hash,
  blockNumber,
  error,
}: {
  status: TxStatus;
  hash?: `0x${string}`;
  blockNumber?: bigint;
  error: Error | null;
}) {
  if (status === "idle") return null;

  const box = {
    sending: "border-foreground/20",
    pending: "border-yellow-500/40 bg-yellow-500/10",
    confirmed: "border-green-500/40 bg-green-500/10",
    failed: "border-red-500/40 bg-red-500/10",
  }[status];

  return (
    <div className={`flex flex-col gap-1 rounded border p-3 text-sm ${box}`} aria-live="polite">
      {status === "sending" && <p>Sending… Please confirm the transaction in MetaMask.</p>}
      {status === "pending" && <p>Pending. Waiting for the network to confirm it…</p>}
      {status === "confirmed" && (
        <p className="text-green-600">
          Confirmed{blockNumber !== undefined ? ` in block ${blockNumber.toString()}` : ""}.
        </p>
      )}
      {status === "failed" && (
        <p className="text-red-600">
          Failed. {error ? errorText(error) : "The transaction was reverted."}
        </p>
      )}
      {hash && (
        <a
          href={`${sepolia.blockExplorers.default.url}/tx/${hash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="self-start font-mono underline"
        >
          View on Sepolia Etherscan ({shortAddress(hash)})
        </a>
      )}
    </div>
  );
}
