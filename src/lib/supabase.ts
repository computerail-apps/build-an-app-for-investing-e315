import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  // eslint-disable-next-line no-console
  console.error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables."
  );
}

export const supabase = createClient(
  supabaseUrl ?? "",
  supabaseAnonKey ?? ""
);

export type WatchlistRow = {
  id: string;
  user_id: string;
  coin_id: string;
  coin_symbol: string | null;
  coin_name: string | null;
  created_at: string;
};

export type PortfolioHoldingRow = {
  id: string;
  user_id: string;
  coin_id: string;
  coin_symbol: string | null;
  coin_name: string | null;
  quantity: number;
  avg_buy_price_usd: number;
  created_at: string;
  updated_at: string;
};
