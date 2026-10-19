// Форматування для відображення. У сторі ціни лишаються рядками,
// у число перетворюємо лише тут, щоб показати.
const priceFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// Дешеві монети (< $1) — більше знаків після коми.
const smallPriceFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 4,
  maximumFractionDigits: 6,
});

const changeFormat = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

const volumeFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

export function formatPrice(price: string): string {
  const n = Number(price);
  return (Math.abs(n) < 1 ? smallPriceFormat : priceFormat).format(n);
}

/** change24h приходить у відсотках ("1.23"), а style: "percent" чекає частку (0.0123). */
export function formatChange(change24h: string): string {
  return changeFormat.format(Number(change24h) / 100);
}

export function formatVolume(volume24h: string): string {
  return volumeFormat.format(Number(volume24h));
}
