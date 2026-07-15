import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Trash2, Star, LogIn } from "lucide-react";
import { supabase, WatchlistRow } from "../lib/supabase";
import { getSimplePrices, searchCoins } from "../lib/coingecko";
import { useAuth } from "../lib/useAuth";

type Props = {
  navigate: (path: string) => void;
  onAuthClick: () => void;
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

export default function Watchlist({ navigate, onAuthClick }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");

  const watchlistQuery = useQuery({
    queryKey: ["watchlist", user?.id],
    queryFn: async (): Promise<WatchlistRow[]> => {
      const { data, error } = await supabase
        .from("watchlist")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  const coinIds = (watchlistQuery.data ?? []).map((r) => r.coin_id);

  const pricesQuery = useQuery({
    queryKey: ["watchlist-prices", coinIds.join(",")],
    queryFn: () => getSimplePrices(coinIds),
    enabled: coinIds.length > 0,
    refetchInterval: 30_000,
  });

  const searchQuery = useQuery({
    queryKey: ["search", query],
    queryFn: () => searchCoins(query),
    enabled: query.trim().length > 1,
  });

  const addMutation = useMutation({
    mutationFn: async (coin: { id: string; symbol: string; name: string }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("watchlist").insert({
        user_id: user.id,
        coin_id: coin.id,
        coin_symbol: coin.symbol,
        coin_name: coin.name,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["watchlist", user?.id] });
      setQuery("");
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("watchlist").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["watchlist", user?.id] });
    },
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Star className="mx-auto mb-4 h-10 w-10 text-slate-600" />
        <h1 className="mb-2 text-xl font-bold text-white">
          Sign in to build your watchlist
        </h1>
        <p className="mb-6 text-slate-400">
          Track live prices for the coins you care about, synced to your account.
        </p>
        <button
          onClick={onAuthClick}
          className="mx-auto flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          <LogIn className="h-4 w-4" /> Sign in
        </button>
      </div>
    );
  }

  const existingIds = new Set(coinIds);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold text-white">Watchlist</h1>

      <div className="relative mb-6">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for a coin to add…"
          className="w-full rounded-md border border-slate-700 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
        />
        {query.trim().length > 1 && (
          <div className="absolute z-10 mt-1 w-full rounded-md border border-slate-700 bg-slate-900 shadow-lg">
            {searchQuery.isLoading ? (
              <p className="p-3 text-sm text-slate-500">Searching…</p>
            ) : searchQuery.isError ? (
              <p className="p-3 text-sm text-red-400">Search failed</p>
            ) : searchQuery.data && searchQuery.data.coins.length > 0 ? (
              searchQuery.data.coins.slice(0, 8).map((coin) => (
                <button
                  key={coin.id}
                  disabled={existingIds.has(coin.id) || addMutation.isPending}
                  onClick={() =>
                    addMutation.mutate({
                      id: coin.id,
                      symbol: coin.symbol,
                      name: coin.name,
                    })
                  }
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <img src={coin.thumb} alt={coin.name} className="h-4 w-4 rounded-full" />
                  {coin.name}
                  <span className="text-slate-500">{coin.symbol.toUpperCase()}</span>
                  {existingIds.has(coin.id) && (
                    <span className="ml-auto text-xs text-slate-500">Added</span>
                  )}
                </button>
              ))
            ) : (
              <p className="p-3 text-sm text-slate-500">No coins found.</p>
            )}
          </div>
        )}
      </div>

      {addMutation.isError && (
        <p className="mb-3 text-sm text-red-400">
          {(addMutation.error as Error).message}
        </p>
      )}

      {watchlistQuery.isLoading ? (
        <p className="text-slate-500">Loading watchlist…</p>
      ) : watchlistQuery.isError ? (
        <p className="text-sm text-red-400">
          Failed to load watchlist: {(watchlistQuery.error as Error).message}
        </p>
      ) : (watchlistQuery.data ?? []).length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center text-slate-500">
          Your watchlist is empty. Search above to add coins.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-left text-slate-400">
                <th className="p-3">Coin</th>
                <th className="p-3 text-right">Price</th>
                <th className="p-3 text-right">24h</th>
                <th className="p-3 text-right">Market Cap</th>
                <th className="p-3 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {watchlistQuery.data!.map((row) => {
                const price = pricesQuery.data?.[row.coin_id];
                return (
                  <tr
                    key={row.id}
                    className="border-b border-slate-800/60 hover:bg-slate-800/40"
                  >
                    <td
                      className="cursor-pointer p-3 font-medium text-white"
                      onClick={() => navigate(`/coin/${row.coin_id}`)}
                    >
                      {row.coin_name}{" "}
                      <span className="text-slate-500">
                        {row.coin_symbol?.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 text-right text-white">
                      {pricesQuery.isLoading
                        ? "…"
                        : formatUsd(price?.usd)}
                    </td>
                    <td
                      className={`p-3 text-right ${
                        (price?.usd_24h_change ?? 0) >= 0
                          ? "text-emerald-400"
                          : "text-red-400"
                      }`}
                    >
                      {price?.usd_24h_change !== undefined
                        ? `${price.usd_24h_change.toFixed(2)}%`
                        : "—"}
                    </td>
                    <td className="p-3 text-right text-slate-300">
                      {formatCompact(price?.usd_market_cap)}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => removeMutation.mutate(row.id)}
                        disabled={removeMutation.isPending}
                        className="text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
