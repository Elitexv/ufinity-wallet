// Server-side token search backed by the 1inch public token lists
// (tokens.1inch.io/v1.2/{chainId}), the same source used to verify the
// curated token addresses in lib/chains/evm.ts and lib/chains/solana.ts.

const TOKENS_BASE = "https://tokens.1inch.io/v1.2";
const SOLANA_LIST_ID = "501"; // 1inch's chainId slot for Solana token lists

export type TokenListEntry = {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
};

async function fetchTokenList(listId: number | string): Promise<Record<string, TokenListEntry>> {
  const res = await fetch(`${TOKENS_BASE}/${listId}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`Token list fetch failed (${res.status})`);
  return res.json();
}

export async function fetchEvmTokenList(chainId: number): Promise<Record<string, TokenListEntry>> {
  return fetchTokenList(chainId);
}

export async function fetchSolanaTokenList(): Promise<Record<string, TokenListEntry>> {
  return fetchTokenList(SOLANA_LIST_ID);
}

export function searchTokenList(list: Record<string, TokenListEntry>, query: string, limit = 20): TokenListEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const entries = Object.values(list);

  const exactAddress = list[q] ?? entries.find((t) => t.address.toLowerCase() === q);
  if (exactAddress) return [exactAddress];

  const symbolMatches: TokenListEntry[] = [];
  const nameMatches: TokenListEntry[] = [];
  for (const entry of entries) {
    const symbol = entry.symbol.toLowerCase();
    const name = entry.name.toLowerCase();
    if (symbol === q) symbolMatches.unshift(entry);
    else if (symbol.startsWith(q)) symbolMatches.push(entry);
    else if (name.includes(q)) nameMatches.push(entry);
    if (symbolMatches.length >= limit) break;
  }

  return [...symbolMatches, ...nameMatches].slice(0, limit);
}
