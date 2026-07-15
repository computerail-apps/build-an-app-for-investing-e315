const BASE = "https://api.coingecko.com/api/v3";

async function cgFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `CoinGecko request failed (${res.status}): ${path} ${text}`
    );
  }
  return res.json() as Promise<T>;
}

export type MarketCoin = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  price_change_percentage_24h: number | null;
  total_volume: number;
  circulating_supply: number;
  high_24h: number;
  low_24h: number;
};

export function getMarkets(page = 1, perPage = 50): Promise<MarketCoin[]> {
  return cgFetch<MarketCoin[]>(
    `/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=false&price_change_percentage=24h`
  );
}

export type TrendingResponse = {
  coins: {
    item: {
      id: string;
      name: string;
      symbol: string;
      market_cap_rank: number;
      thumb: string;
      data?: {
        price?: string;
        price_change_percentage_24h?: Record<string, number>;
      };
    };
  }[];
};

export function getTrending(): Promise<TrendingResponse> {
  return cgFetch<TrendingResponse>(`/search/trending`);
}

export type GlobalResponse = {
  data: {
    active_cryptocurrencies: number;
    markets: number;
    total_market_cap: Record<string, number>;
    total_volume: Record<string, number>;
    market_cap_percentage: Record<string, number>;
    market_cap_change_percentage_24h_usd: number;
  };
};

export function getGlobal(): Promise<GlobalResponse> {
  return cgFetch<GlobalResponse>(`/global`);
}

export type SimplePriceResponse = Record<
  string,
  { usd: number; usd_24h_change?: number; usd_market_cap?: number }
>;

export function getSimplePrices(
  ids: string[]
): Promise<SimplePriceResponse> {
  if (ids.length === 0) return Promise.resolve({});
  const idsParam = encodeURIComponent(ids.join(","));
  return cgFetch<SimplePriceResponse>(
    `/simple/price?ids=${idsParam}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true`
  );
}

export type CoinDetail = {
  id: string;
  symbol: string;
  name: string;
  image: { large: string; small: string; thumb: string };
  description: { en: string };
  market_cap_rank: number;
  market_data: {
    current_price: { usd: number };
    market_cap: { usd: number };
    total_volume: { usd: number };
    high_24h: { usd: number };
    low_24h: { usd: number };
    price_change_percentage_24h: number;
    price_change_percentage_7d: number;
    circulating_supply: number;
    total_supply: number | null;
    ath: { usd: number };
    atl: { usd: number };
  };
  links: { homepage: string[] };
};

export function getCoin(id: string): Promise<CoinDetail> {
  return cgFetch<CoinDetail>(
    `/coins/${id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`
  );
}

export type MarketChartResponse = {
  prices: [number, number][];
};

export function getMarketChart(
  id: string,
  days: number | "max" = 30
): Promise<MarketChartResponse> {
  return cgFetch<MarketChartResponse>(
    `/coins/${id}/market_chart?vs_currency=usd&days=${days}`
  );
}

export type SearchResponse = {
  coins: {
    id: string;
    name: string;
    symbol: string;
    market_cap_rank: number | null;
    thumb: string;
  }[];
};

export function searchCoins(query: string): Promise<SearchResponse> {
  return cgFetch<SearchResponse>(`/search?query=${encodeURIComponent(query)}`);
}
