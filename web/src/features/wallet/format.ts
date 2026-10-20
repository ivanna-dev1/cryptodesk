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
  if (error.name === "UserRejectedRequestError") return "You rejected the request in MetaMask.";
  // Помилки viem мають коротке повідомлення без технічних деталей.
  if ("shortMessage" in error && typeof error.shortMessage === "string") {
    return error.shortMessage;
  }
  return error.message;
}
