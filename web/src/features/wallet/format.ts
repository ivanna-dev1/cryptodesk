import { formatEther } from "viem";

/** 0x1234567890abcdef… → 0x1234…cdef */
export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/**
 * Баланс у wei (bigint) → рядок ETH, не більше `maxDecimals` знаків після коми.
 * Без float: formatEther повертає точний рядок, ми лише обрізаємо зайві знаки.
 */
export function formatEth(wei: bigint, maxDecimals = 6): string {
  const [whole, fraction = ""] = formatEther(wei).split(".");
  const cut = fraction.slice(0, maxDecimals).replace(/0+$/, "");
  return cut ? `${whole}.${cut}` : whole;
}

/** Зрозумілий текст помилки з wagmi / viem. */
export function errorText(error: Error): string {
  // viem загортає помилки: напр. TransactionExecutionError → … → UserRejectedRequestError.
  // Шукаємо потрібну причину по всьому ланцюжку `cause`. Порівнюємо за name, не instanceof:
  // у бандлі може опинитись кілька копій viem, і instanceof тоді не спрацює.
  const has = (name: string) => {
    for (let e: unknown = error; e instanceof Error; e = e.cause) {
      if (e.name === name) return true;
    }
    return false;
  };

  if (has("UserRejectedRequestError")) return "You rejected the request in MetaMask.";
  if (has("InsufficientFundsError")) {
    return "Not enough ETH to pay the amount and the network fee.";
  }
  // Помилки viem мають коротке повідомлення без технічних деталей.
  if ("shortMessage" in error && typeof error.shortMessage === "string") {
    return error.shortMessage;
  }
  return error.message;
}
