// Server-side helper for the 1inch Classic Swap API (EVM).
// Requires ONEINCH_API_KEY (get one free at https://portal.1inch.dev) — kept
// server-side only and never exposed to the browser. If 1inch changes their
// path version (currently v6.0), update ONEINCH_API_BASE below.

const ONEINCH_API_BASE = "https://api.1inch.dev/swap/v6.0";

function requireApiKey(): string {
  const key = process.env.ONEINCH_API_KEY;
  if (!key) {
    throw new Error(
      "ONEINCH_API_KEY is not set. Get a free key at https://portal.1inch.dev and add it to .env.local"
    );
  }
  return key;
}

async function oneInchFetch(chainId: number, path: string, params: Record<string, string>) {
  const apiKey = requireApiKey();
  const url = new URL(`${ONEINCH_API_BASE}/${chainId}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
    cache: "no-store",
  });
  const body = await res.json();
  if (!res.ok) {
    const message = typeof body?.description === "string" ? body.description : `1inch API error (${res.status})`;
    throw new Error(message);
  }
  return body;
}

export function getQuote(chainId: number, src: string, dst: string, amount: string) {
  return oneInchFetch(chainId, "/quote", { src, dst, amount, includeGas: "true" });
}

export function buildSwapTx(
  chainId: number,
  params: { src: string; dst: string; amount: string; from: string; slippage: string }
) {
  return oneInchFetch(chainId, "/swap", { ...params, disableEstimate: "false" });
}

export function getAllowance(chainId: number, tokenAddress: string, walletAddress: string) {
  return oneInchFetch(chainId, "/approve/allowance", { tokenAddress, walletAddress });
}

export function buildApproveTx(chainId: number, tokenAddress: string, amount?: string) {
  return oneInchFetch(chainId, "/approve/transaction", amount ? { tokenAddress, amount } : { tokenAddress });
}
