import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PairView } from "@/features/chart/PairView";
import { CHART_SYMBOLS, isChartSymbol } from "@/features/chart/pairs";

// Усі пари відомі заздалегідь — сторінки для них будуються наперед.
export function generateStaticParams() {
  return CHART_SYMBOLS.map((symbol) => ({ symbol }));
}

export async function generateMetadata({ params }: PageProps<"/pair/[symbol]">): Promise<Metadata> {
  const { symbol } = await params;
  return { title: `${decodeURIComponent(symbol).toUpperCase()} · CryptoDesk` };
}

// /pair/BTC-USD (або /pair/btc-usd). Невідома пара → 404.
// Cache Components: params — дані з URL, тому читаємо їх усередині <Suspense>.
export default function PairPage({ params }: PageProps<"/pair/[symbol]">) {
  return (
    <Suspense fallback={<p className="text-sm text-foreground/60">Loading…</p>}>
      <PairContent params={params} />
    </Suspense>
  );
}

async function PairContent({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol: raw } = await params;
  const symbol = decodeURIComponent(raw).toUpperCase();
  if (!isChartSymbol(symbol)) notFound();

  return <PairView symbol={symbol} />;
}
