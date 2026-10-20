import { isAddress, parseEther } from "viem";
import { formatEth } from "./format";

export type SendInput = { to: `0x${string}`; value: bigint };

export type SendCheck = {
  input?: SendInput; // є лише тоді, коли обидва поля правильні
  toError?: string;
  amountError?: string;
};

// Ціле або дробове число: "1", "0.01", ".5". Без знаків, без експоненти.
const AMOUNT_RE = /^(\d+\.?\d*|\.\d+)$/;

/**
 * Перевірка форми «адреса + сума».
 * Сума — рядок → parseEther → bigint (wei). Float не використовуємо.
 * `balance` — у wei; якщо ще не завантажений, порівняння з балансом пропускаємо.
 */
export function validateSend(toRaw: string, amountRaw: string, balance?: bigint): SendCheck {
  const result: SendCheck = {};
  const to = toRaw.trim();
  // Кома — для зручності (так пишуть суму в багатьох країнах).
  const amount = amountRaw.trim().replace(",", ".");

  if (!to) {
    result.toError = "Enter an address.";
  } else if (!isAddress(to)) {
    // isAddress перевіряє і формат 0x + 40 hex, і контрольну суму (великі / малі літери).
    result.toError = "This is not a valid Ethereum address.";
  }

  let value: bigint | undefined;
  if (!amount) {
    result.amountError = "Enter an amount.";
  } else if (!AMOUNT_RE.test(amount)) {
    result.amountError = "Enter a number, for example 0.01.";
  } else if ((amount.split(".")[1] ?? "").length > 18) {
    result.amountError = "Use no more than 18 digits after the dot.";
  } else {
    value = parseEther(amount);
    if (value === BigInt(0)) {
      result.amountError = "The amount must be more than 0.";
    } else if (balance !== undefined && value > balance) {
      result.amountError = `Not enough ETH. Your balance is ${formatEth(balance)} ETH.`;
    }
  }

  if (!result.toError && !result.amountError && value !== undefined) {
    result.input = { to: to as `0x${string}`, value };
  }
  return result;
}
