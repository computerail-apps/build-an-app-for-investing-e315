import { useQuery } from "@tanstack/react-query";
import { getGlobal, getMarkets, getTrending } from "../lib/coingecko";
import { TrendingUp, TrendingDown, Globe2, Flame } from "lucide-react";

type Props = {
  navigate: (path: string) => void;
};

function formatUsd(n: number | undefined | null, digits = 2): string {
  if (n === undefined || n === null || Number.isNaN(n)) return "—";
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: digits,
    minimumFractionDigits: n < 1 ? 4 : digits,
  });
}

function formatCompact(n: number | undefined | null): string {
  if (n === undefined || n === null || Number.isNaN(n)) return "—";
  return n.toLocaleString("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  });
}

export default function Dashboard({ navigate }: Props) {
  const marketsQuery = useQuery({
    queryKey: ["markets"],
    queryFn: () => getMarkets(1, 50),
    refetchInterval: 60_000,
  });

  const trendingQuery = useQuery({
    queryKey: ["trending"],
    queryFn: getTrending,
    refetchInterval: 120_000,
  });

  const globalQuery = useQuery({
    queryKey: ["global"],
    queryFn: getGlobal,
    refetchInterval: 120_000,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold text-white">Market Dashboard</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="mb-1 flex items-center gap-2 text-slate-400">
            <Globe2 className="h-4 w-4" /> Total Market Cap
          </div>
          {globalQuery.isLoading ? (
            <p className="text-slate-500">Loading…</p>
          ) : globalQuery.isError ? (
            <p className="text-red-400 text-sm">Failed to load global data</p>
          ) : (
            <p className="text-xl font-semibold text-white">
              {formatCompact(globalQuery.data?.data.total_market_cap.usd)}
              <span className="ml-2 text-sm text-slate-500">USD</span>
            </p>
          )}
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="mb-1 flex items-center gap-2 text-slate-400">
            <TrendingUp className="h-4 w-4" /> 24h Volume
          </div>
          {globalQuery.isLoading ? (
            <p className="text-slate-500">Loading…</p>
          ) : globalQuery.isError ? (
            <p className="text-red-400 text-sm">Failed to load global data</p>
          ) : (
            <p className="text-xl font-semibold text-white">
              {formatCompact(globalQuery.data?.data.total_volume.usd)}
              <span className="ml-2 text-sm text-slate-500">USD</span>
            </p>
          )}
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="mb-1 flex items-center gap-2 text-slate-400">
            {(globalQuery.data?.data.market_cap_change_percentage_24h_usd ??
              0) >= 0 ? (
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-400" />
            )}
            Market Cap Change (24h)
          </div>
          {globalQuery.isLoading ? (
            <p className="text-slate-500">Loading…</p>
          ) : globalQuery.isError ? (
            <p className="text-red-400 text-sm">Failed to load global data</p>
          ) : (
            <p
              className={`text-xl font-semibold ${
                (globalQuery.data?.data
                  .market_cap_change_percentage_24h_usd ?? 0) >= 0
                  ? "text-emerald-400"
                  : "text-red-400"
              }`}
            >
              {globalQuery.data?.data.market_cap_change_percentage_24h_usd.toFixed(
                2
              )}
              %
            </p>
          )}
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-slate-800 bg-slate-900 p-4">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-white">
          <Flame className="h-5 w-5 text-orange-400" /> Trending Coins
        </h2>
        {trendingQuery.isLoading ? (
          <p className="text-slate-500">Loading trending coins…</p>
        ) : trendingQuery.isError ? (
          <p className="text-sm text-red-400">Failed to load trending coins</p>
        ) : trendingQuery.data && trendingQuery.data.coins.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {trendingQuery.data.coins.slice(0, 10).map(({ item }) => (
              <button
                key={item.id}
                onClick={() => navigate(`/coin/${item.id}`)}
                className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-200 hover:border-emerald-500"
              >
                <img src={item.thumb} alt={item.name} className="h-4 w-4 rounded-full" />
                {item.name}
                <span className="text-slate-500">{item.symbol.toUpperCase()}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-slate-500">No trending data available.</p>
        )}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900">
        <h2 className="border-b border-slate-800 p-4 text-lg font-semibold text-white">
          Top Coins by Market Cap
        </h2>
        {marketsQuery.isLoading ? (
          <p className="p-4 text-slate-500">Loading market data…</p>
        ) : marketsQuery.isError ? (
          <p className="p-4 text-sm text-red-400">
            Failed to load market data: {(marketsQuery.error as Error).message}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-left text-slate-400">
                  <th className="p-3">#</th>
                  <th className="p-3">Coin</th>
                  <th className="p-3 text-right">Price</th>
                  <th className="p-3 text-right">24h</th>
                  <th className="p-3 text-right">Market Cap</th>
                  <th className="p-3 text-right">Volume</th>
                </tr>
              </thead>
              <tbody>
                {marketsQuery.data?.map((coin) => (
                  <tr
                    key={coin.id}
                    onClick={() => navigate(`/coin/${coin.id}`)}
                    className="cursor-pointer border-b border-slate-800/60 hover:bg-slate-800/40"
                  >
                    <td className="p-3 text-slate-500">{coin.market_cap_rank}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <img src={coin.image} alt={coin.name} className="h-5 w-5 rounded-full" />
                        <span className="font-medium text-white">{coin.name}</span>
                        <span className="text-slate-500">{coin.symbol.toUpperCase()}</span>
                      </div>
                    </td>
                    <td className="p-3 text-right text-white">
                      {formatUsd(coin.current_price)}
                    </td>
                    <td
                      className={`p-3 text-right ${
                        (coin.price_change_percentage_24h ?? 0) >= 0
                          ? "text-emerald-400"
                          : "text-red-400"
                      }`}
                    >
                      {coin.price_change_percentage_24h !== null
                        ? `${coin.price_change_percentage_24h.toFixed(2)}%`
                        : "—"}
                    </td>
                    <td className="p-3 text-right text-slate-300">
                      {formatCompact(coin.market_cap)}
                    </td>
                    <td className="p-3 text-right text-slate-300">
                      {formatCompact(coin.total_volume)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
