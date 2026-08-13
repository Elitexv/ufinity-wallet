"use client";

import { useEffect, useState } from "react";
import { formatUnits, erc20Abi, type Address } from "viem";
import { getEvmPublicClient, EVM_TOKENS, type EvmChainId } from "@/lib/chains/evm";
import type { CustomEvmToken } from "@/lib/wallet/customTokens";

export type TokenBalance = {
  symbol: string;
  name: string;
  address: Address | "native";
  decimals: number;
  formatted: string;
  usdPrice: number | null;
  usdValue: number | null;
  change24h: number | null;
  logoURI: string | null;
};

type PriceInfo = { usd: number; usd_24h_change: number | null };
type PricesResponse = { native: PriceInfo | null; tokens: Record<string, PriceInfo> };
type LogosResponse = { logos: Record<string, string | null> };

export function useEvmBalances(address: Address | undefined, chainId: EvmChainId, customTokens: CustomEvmToken[] = []) {
  const [balances, setBalances] = useState<TokenBalance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!address) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function run() {
      try {
        const client = getEvmPublicClient(chainId);
        const chain = client.chain!;
        const curated = EVM_TOKENS[chainId];
        const tokens = [...curated, ...customTokens.filter((c) => !curated.some((t) => t.address.toLowerCase() === c.address.toLowerCase()))];
        const extraParam = customTokens.map((t) => t.address).join(",");
        const logoAddresses = ["native", ...tokens.map((t) => t.address)].join(",");

        const [nativeBalance, tokenResults, prices, logos] = await Promise.all([
          client.getBalance({ address: address! }),
          client.multicall({
            contracts: tokens.map((t) => ({
              address: t.address,
              abi: erc20Abi,
              functionName: "balanceOf",
              args: [address!],
            })),
          }),
          fetch(`/api/prices?chain=evm&chainId=${chainId}${extraParam ? `&extra=${extraParam}` : ""}`)
            .then((r) => (r.ok ? (r.json() as Promise<PricesResponse>) : null))
            .catch(() => null),
          fetch(`/api/tokens/logos?chain=evm&chainId=${chainId}&addresses=${logoAddresses}`)
            .then((r) => (r.ok ? (r.json() as Promise<LogosResponse>) : null))
            .catch(() => null),
        ]);

        if (cancelled) return;

        const nativeFormatted = formatUnits(nativeBalance, chain.nativeCurrency.decimals);
        const results: TokenBalance[] = [
          {
            symbol: chain.nativeCurrency.symbol,
            name: chain.nativeCurrency.name,
            address: "native",
            decimals: chain.nativeCurrency.decimals,
            formatted: nativeFormatted,
            logoURI: logos?.logos?.["native"] ?? null,
            ...priceFields(nativeFormatted, prices?.native ?? null),
          },
          ...tokens.map((t, i) => {
            const result = tokenResults[i];
            const raw = result.status === "success" ? (result.result as bigint) : 0n;
            const formatted = formatUnits(raw, t.decimals);
            const price = prices?.tokens?.[t.address.toLowerCase()] ?? null;
            return {
              symbol: t.symbol,
              name: t.name,
              address: t.address,
              decimals: t.decimals,
              formatted,
              logoURI: logos?.logos?.[t.address] ?? null,
              ...priceFields(formatted, price),
            };
          }),
        ];
        setBalances(results);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load balances");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, chainId, JSON.stringify(customTokens)]);

  return { balances, loading, error };
}

function priceFields(formattedAmount: string, price: PriceInfo | null) {
  if (!price) return { usdPrice: null, usdValue: null, change24h: null };
  const amount = Number(formattedAmount);
  return {
    usdPrice: price.usd,
    usdValue: Number.isFinite(amount) ? amount * price.usd : null,
    change24h: price.usd_24h_change,
  };
}
