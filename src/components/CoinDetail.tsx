import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { getCoin, getMarketChart } from "../lib/coingecko";

type Props = {
  coinId: string;
  navigate: (path: string) => void;
};

function formatUsd(n: number | undefined | null): string {
  if (n === undefined || n === null || Number.isNaN(n)) return "—";
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: n < 1 ? 6 : 2,
  });
}

function formatCompact(n: number | undefined | null): string {
  if (n === undefined || n === null || Number.isNaN(n)) return "—";
  return n.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 });
}

const RANGE_OPTIONS: { label: string; days: number | "max" }[] = [
  { label: "24h", days: 1 },
  { label: "7d", days: 7 },
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
  { label: "1y", days: 365 },
];

function PriceChart({ points }: { points: [number, number][] }) {
  if (points.length < 2) {
    return (
      <p className="p-6 text-center text-slate-500">Not enough chart data.</p>
    );
  }
  const width = 800;
  const height = 240;
  const prices = points.map((p) => p[1]);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;

  const path = points
    .map(([, price], i) => {
      const x = (i / (points.length - 1)) * width;
      const y = height - ((price - min) / range) * height;
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  const first = prices[0];
  const last = prices[prices.length - 1];
  const positive = last >= first;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-56 w-full"
      preserveAspectRatio="none"
    >
      <path
        d={path}
        fill="none"
        stroke={positive ? "#34d399" : "#f87171"}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function CoinDetail({ coinId, navigate }: Props) {
  const [days, setDays] = useState<number | "max">(30);

  const coinQuery = useQuery({
    queryKey: ["coin", coinId],
    queryFn: () => getCoin(coinId),
  });

  const chartQuery = useQuery({
    queryKey: ["market-chart", coinId, days],
    queryFn: () => getMarketChart(coinId, days),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <button
        onClick={() => navigate("/dashboard")}
        className="mb-4 flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      {coinQuery.isLoading ? (
        <p className="text-slate-500">Loading coin data…</p>
      ) : coinQuery.isError ? (
        <p className="text-sm text-red-400">
          Failed to load coin: {(coinQuery.error as Error).message}
        </p>
      ) : coinQuery.data ? (
        <>
          <div className="mb-6 flex items-center gap-3">
            <img
              src={coinQuery.data.image.large}
              alt={coinQuery.data.name}
              className="h-10 w-10 rounded-full"
            />
            <div>
              <h1 className="text-2xl font-bold text-white">
                {coinQuery.data.name}{" "}
                <span className="text-slate-500">
                  {coinQuery.data.symbol.toUpperCase()}
                </span>
              </h1>
              <p className="text-slate-500">
                Rank #{coinQuery.data.market_cap_rank ?? "—"}
              </p>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Price</p>
              <p className="text-lg font-semibold text-white">
                {formatUsd(coinQuery.data.market_data.current_price.usd)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-500">24h Change</p>
              <p
                className={`text-lg font-semibold ${
                  coinQuery.data.market_data.price_change_percentage_24h >= 0
                    ? "text-emerald-400"
                    : "text-red-400"
                }`}
              >
                {coinQuery.data.market_data.price_change_percentage_24h.toFixed(2)}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Market Cap</p>
              <p className="text-lg font-semibold text-white">
                {formatCompact(coinQuery.data.market_data.market_cap.usd)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-500">24h Volume</p>
              <p className="text-lg font-semibold text-white">
                {formatCompact(coinQuery.data.market_data.total_volume.usd)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-500">24h High</p>
              <p className="text-lg font-semibold text-white">
                {formatUsd(coinQuery.data.market_data.high_24h.usd)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-500">24h Low</p>
              <p className="text-lg font-semibold text-white">
                {formatUsd(coinQuery.data.market_data.low_24h.usd)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-500">All-Time High</p>
              <p className="text-lg font-semibold text-white">
                {formatUsd(coinQuery.data.market_data.ath.usd)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-500">All-Time Low</p>
              <p className="text-lg font-semibold text-white">
                {formatUsd(coinQuery.data.market_data.atl.usd)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Price Chart</h2>
              <div className="flex gap-1">
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => setDays(opt.days)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      days === opt.days
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            {chartQuery.isLoading ? (
              <p className="p-6 text-center text-slate-500">Loading chart…</p>
            ) : chartQuery.isError ? (
              <p className="p-6 text-center text-sm text-red-400">
                Failed to load chart: {(chartQuery.error as Error).message}
              </p>
            ) : (
              <PriceChart points={chartQuery.data?.prices ?? []} />
            )}
          </div>

          {coinQuery.data.description.en && (
            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <h2 className="mb-2 text-lg font-semibold text-white">About</h2>
              <p
                className="text-sm leading-relaxed text-slate-400"
                dangerouslySetInnerHTML={{
                  __html: coinQuery.data.description.en.split(". ")[0] + ".",
                }}
              />
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
