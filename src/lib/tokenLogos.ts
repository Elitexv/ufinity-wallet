// Server-side logo lookup, backed by the same cached 1inch token lists used
// for search (lib/tokenSearch.ts) — no separate icon service needed.

import { fetchEvmTokenList, fetchSolanaTokenList } from "./tokenSearch";
import { EVM_TOKENS, type EvmChainId } from "./chains/evm";
import { SOL_MINT_PLACEHOLDER } from "./chains/solana";

// Native assets (ETH, MATIC, SOL) have no contract address of their own, so
// there's nothing to look up in a token-by-address list. Proxy through the
// chain's wrapped-native token entry, which carries the same mark.
function nativeProxyAddress(chainId: EvmChainId): string | null {
  const wrapped = EVM_TOKENS[chainId].find((t) => t.symbol.startsWith("W"));
  return wrapped?.address.toLowerCase() ?? null;
}

export async function getEvmLogos(chainId: EvmChainId, addresses: string[]): Promise<Record<string, string | null>> {
  const list = await fetchEvmTokenList(chainId);
  const out: Record<string, string | null> = {};
  for (const addr of addresses) {
    const key = addr === "native" ? nativeProxyAddress(chainId) : addr.toLowerCase();
    out[addr] = (key && list[key]?.logoURI) || null;
  }
  return out;
}

export async function getSolanaLogos(mints: string[]): Promise<Record<string, string | null>> {
  const list = await fetchSolanaTokenList();
  const out: Record<string, string | null> = {};
  for (const mint of mints) {
    const key = mint === "native" ? SOL_MINT_PLACEHOLDER : mint;
    out[mint] = list[key]?.logoURI ?? null;
  }
  return out;
}
