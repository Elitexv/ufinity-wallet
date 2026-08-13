// Server-side helper for CoinGecko's free public API. Endpoints and platform
// ids verified directly against api.coingecko.com — see comments below.

const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

export type PriceInfo = { usd: number; usd_24h_change: number | null };

// CoinGecko "asset platform" ids for the /simple/token_price/{platform} endpoint.
export const COINGECKO_EVM_PLATFORM: Record<number, string> = {
  1: "ethereum",
  8453: "base",
  42161: "arbitrum-one",
  137: "polygon-pos",
};

// CoinGecko coin ids for each chain's native asset (used with /simple/price).
export const COINGECKO_NATIVE_COIN_ID: Record<number, string> = {
  1: "ethereum",
  8453: "ethereum", // Base's native gas token is ETH
  42161: "ethereum",
  137: "matic-network",
};

export const COINGECKO_SOLANA_PLATFORM = "solana";
export const COINGECKO_SOLANA_NATIVE_COIN_ID = "solana";

async function coingeckoFetch(path: string): Promise<Record<string, Partial<PriceInfo>>> {
  const apiKey = process.env.COINGECKO_API_KEY;
  const res = await fetch(`${COINGECKO_BASE}${path}`, {
    headers: { Accept: "application/json", ...(apiKey ? { "x-cg-demo-api-key": apiKey } : {}) },
    next: { revalidate: 30 },
  });
  if (!res.ok) throw new Error(`CoinGecko error (${res.status})`);
  return res.json();
}

export async function getNativeCoinPrices(coinIds: string[]): Promise<Record<string, PriceInfo>> {
  if (coinIds.length === 0) return {};
  const ids = [...new Set(coinIds)].join(",");
  const raw = await coingeckoFetch(`/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
  return normalize(raw);
}

export async function getTokenPrices(platform: string, addresses: string[]): Promise<Record<string, PriceInfo>> {
  if (addresses.length === 0) return {};
  // The keyless public API caps requests at a single contract_addresses entry
  // (batching is a Demo/paid-key feature), so fetch each address separately.
  const results = await Promise.all(
    addresses.map((address) =>
      coingeckoFetch(`/simple/token_price/${platform}?contract_addresses=${address}&vs_currencies=usd&include_24hr_change=true`).catch(
        () => ({})
      )
    )
  );
  return normalize(Object.assign({}, ...results));
}

function normalize(raw: Record<string, Partial<PriceInfo>>): Record<string, PriceInfo> {
  const out: Record<string, PriceInfo> = {};
  for (const [key, value] of Object.entries(raw)) {
    out[key.toLowerCase()] = { usd: value.usd ?? 0, usd_24h_change: value.usd_24h_change ?? null };
  }
  return out;
}
