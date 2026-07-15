import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LogIn, Plus, Trash2, Wallet } from "lucide-react";
import { supabase, PortfolioHoldingRow } from "../lib/supabase";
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
    maximumFractionDigits: 2,
  });
}

export default function Portfolio({ navigate, onAuthClick }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [coinQuery, setCoinQuery] = useState("");
  const [selectedCoin, setSelectedCoin] = useState<
    { id: string; symbol: string; name: string } | null
  >(null);
  const [quantity, setQuantity] = useState("");
  const [avgPrice, setAvgPrice] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const holdingsQuery = useQuery({
    queryKey: ["holdings", user?.id],
    queryFn: async (): Promise<PortfolioHoldingRow[]> => {
      const { data, error } = await supabase
        .from("portfolio_holdings")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  const coinIds = (holdingsQuery.data ?? []).map((h) => h.coin_id);

  const pricesQuery = useQuery({
    queryKey: ["holdings-prices", coinIds.join(",")],
    queryFn: () => getSimplePrices(coinIds),
    enabled: coinIds.length > 0,
    refetchInterval: 30_000,
  });

  const searchQuery = useQuery({
    queryKey: ["portfolio-search", coinQuery],
    queryFn: () => searchCoins(coinQuery),
    enabled: coinQuery.trim().length > 1 && !selectedCoin,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      if (!selectedCoin) throw new Error("Select a coin first");
      const q = parseFloat(quantity);
      const p = parseFloat(avgPrice);
      if (!Number.isFinite(q) || q <= 0) throw new Error("Enter a valid quantity");
      if (!Number.isFinite(p) || p < 0) throw new Error("Enter a valid average price");
      const { error } = await supabase.from("portfolio_holdings").insert({
        user_id: user.id,
        coin_id: selectedCoin.id,
        coin_symbol: selectedCoin.symbol,
        coin_name: selectedCoin.name,
        quantity: q,
        avg_buy_price_usd: p,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["holdings", user?.id] });
      setShowForm(false);
      setSelectedCoin(null);
      setCoinQuery("");
      setQuantity("");
      setAvgPrice("");
      setFormError(null);
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Failed to add holding");
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("portfolio_holdings")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["holdings", user?.id] });
    },
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Wallet className="mx-auto mb-4 h-10 w-10 text-slate-600" />
        <h1 className="mb-2 text-xl font-bold text-white">
          Sign in to track your portfolio
        </h1>
        <p className="mb-6 text-slate-400">
          Record your holdings and see live valuation and unrealized gain/loss.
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

  const holdings = holdingsQuery.data ?? [];

  let totalValue = 0;
  let totalCost = 0;
  for (const h of holdings) {
    const price = pricesQuery.data?.[h.coin_id]?.usd;
    if (price !== undefined) {
      totalValue += price * h.quantity;
    }
    totalCost += h.avg_buy_price_usd * h.quantity;
  }
  const totalPnl = totalValue - totalCost;
  const totalPnlPct = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Portfolio</h1>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" /> Add Holding
        </button>
      </div>

      {holdings.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-500">Current Value</p>
            <p className="text-xl font-semibold text-white">
              {pricesQuery.isLoading ? "…" : formatUsd(totalValue)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-500">Cost Basis</p>
            <p className="text-xl font-semibold text-white">{formatUsd(totalCost)}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-500">Unrealized P/L</p>
            <p
              className={`text-xl font-semibold ${
                totalPnl >= 0 ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {pricesQuery.isLoading
                ? "…"
                : `${formatUsd(totalPnl)} (${totalPnlPct.toFixed(2)}%)`}
            </p>
          </div>
        </div>
      )}

      {showForm && (
        <div className="mb-6 rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h2 className="mb-3 text-lg font-semibold text-white">New Holding</h2>
          <div className="mb-3">
            <label className="mb-1 block text-xs text-slate-500">Coin</label>
            {selectedCoin ? (
              <div className="flex items-center justify-between rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                <span>
                  {selectedCoin.name}{" "}
                  <span className="text-slate-500">
                    {selectedCoin.symbol.toUpperCase()}
                  </span>
                </span>
                <button
                  className="text-xs text-slate-400 hover:text-white"
                  onClick={() => {
                    setSelectedCoin(null);
                    setCoinQuery("");
                  }}
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="relative">
                <input
                  value={coinQuery}
                  onChange={(e) => setCoinQuery(e.target.value)}
                  placeholder="Search for a coin…"
                  className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
                />
                {coinQuery.trim().length > 1 && (
                  <div className="absolute z-10 mt-1 w-full rounded-md border border-slate-700 bg-slate-900 shadow-lg">
                    {searchQuery.isLoading ? (
                      <p className="p-3 text-sm text-slate-500">Searching…</p>
                    ) : searchQuery.isError ? (
                      <p className="p-3 text-sm text-red-400">Search failed</p>
                    ) : searchQuery.data && searchQuery.data.coins.length > 0 ? (
                      searchQuery.data.coins.slice(0, 8).map((coin) => (
                        <button
                          key={coin.id}
                          onClick={() =>
                            setSelectedCoin({
                              id: coin.id,
                              symbol: coin.symbol,
                              name: coin.name,
                            })
                          }
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800"
                        >
                          <img
                            src={coin.thumb}
                            alt={coin.name}
                            className="h-4 w-4 rounded-full"
                          />
                          {coin.name}
                          <span className="text-slate-500">
                            {coin.symbol.toUpperCase()}
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="p-3 text-sm text-slate-500">No coins found.</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="mb-3 grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-500">Quantity</label>
              <input
                type="number"
                step="any"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">
                Avg Buy Price (USD)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={avgPrice}
                onChange={(e) => setAvgPrice(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          {formError && <p className="mb-3 text-sm text-red-400">{formError}</p>}
          <button
            onClick={() => addMutation.mutate()}
            disabled={addMutation.isPending}
            className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {addMutation.isPending ? "Saving…" : "Save Holding"}
          </button>
        </div>
      )}

      {holdingsQuery.isLoading ? (
        <p className="text-slate-500">Loading holdings…</p>
      ) : holdingsQuery.isError ? (
        <p className="text-sm text-red-400">
          Failed to load holdings: {(holdingsQuery.error as Error).message}
        </p>
      ) : holdings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center text-slate-500">
          No holdings yet. Click "Add Holding" to record your first position.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-left text-slate-400">
                <th className="p-3">Coin</th>
                <th className="p-3 text-right">Quantity</th>
                <th className="p-3 text-right">Avg Buy Price</th>
                <th className="p-3 text-right">Current Price</th>
                <th className="p-3 text-right">Value</th>
                <th className="p-3 text-right">P/L</th>
                <th className="p-3 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {holdings.map((h) => {
                const price = pricesQuery.data?.[h.coin_id]?.usd;
                const value = price !== undefined ? price * h.quantity : undefined;
                const cost = h.avg_buy_price_usd * h.quantity;
                const pnl = value !== undefined ? value - cost : undefined;
                const pnlPct = cost > 0 && pnl !== undefined ? (pnl / cost) * 100 : undefined;
                return (
                  <tr
                    key={h.id}
                    className="border-b border-slate-800/60 hover:bg-slate-800/40"
                  >
                    <td
                      className="cursor-pointer p-3 font-medium text-white"
                      onClick={() => navigate(`/coin/${h.coin_id}`)}
                    >
                      {h.coin_name}{" "}
                      <span className="text-slate-500">
                        {h.coin_symbol?.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 text-right text-slate-300">{h.quantity}</td>
                    <td className="p-3 text-right text-slate-300">
                      {formatUsd(h.avg_buy_price_usd)}
                    </td>
                    <td className="p-3 text-right text-white">
                      {pricesQuery.isLoading ? "…" : formatUsd(price)}
                    </td>
                    <td className="p-3 text-right text-white">
                      {pricesQuery.isLoading ? "…" : formatUsd(value)}
                    </td>
                    <td
                      className={`p-3 text-right ${
                        pnl !== undefined
                          ? pnl >= 0
                            ? "text-emerald-400"
                            : "text-red-400"
                          : "text-slate-500"
                      }`}
                    >
                      {pnl !== undefined && pnlPct !== undefined
                        ? `${formatUsd(pnl)} (${pnlPct.toFixed(2)}%)`
                        : "—"}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => removeMutation.mutate(h.id)}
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
