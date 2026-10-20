import type { NextRequest } from "next/server";
import { fetchDayCandles } from "@/features/chart/coinbaseCandles";
import { isChartSymbol } from "@/features/chart/pairs";

// GET /api/candles?symbol=BTC-USD → Candle[] (15 хв, остання доба).
// Проксі до біржі: один формат, кеш 60 с (у fetchDayCandles), без CORS у браузері.
export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get("symbol") ?? "";
  if (!isChartSymbol(symbol)) {
    return Response.json({ error: "Unknown pair" }, { status: 400 });
  }

  try {
    const candles = await fetchDayCandles(symbol);
    return Response.json(candles);
  } catch (err) {
    console.error(`[api/candles] ${symbol}:`, err);
    return Response.json({ error: "Exchange is not available" }, { status: 502 });
  }
}
