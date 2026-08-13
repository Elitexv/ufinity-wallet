"use client";

import { useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddress } from "@solana/spl-token";
import { getSolanaConnection, SOLANA_TOKENS } from "@/lib/chains/solana";
import type { CustomSolanaToken } from "@/lib/wallet/customTokens";

export type SolanaBalance = {
  symbol: string;
  name: string;
  mint: "native" | string;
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

export function useSolanaBalances(address: string | undefined, customTokens: CustomSolanaToken[] = []) {
  const [balances, setBalances] = useState<SolanaBalance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!address) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function run() {
      try {
        const connection = getSolanaConnection();
        const owner = new PublicKey(address!);
        const tokens = [...SOLANA_TOKENS, ...customTokens.filter((c) => !SOLANA_TOKENS.some((t) => t.mint === c.mint))];
        const extraParam = customTokens.map((t) => t.mint).join(",");
        const logoMints = ["native", ...tokens.map((t) => t.mint)].join(",");

        const [lamports, tokenResults, prices, logos] = await Promise.all([
          connection.getBalance(owner),
          Promise.all(
            tokens.map(async (t) => {
              try {
                const ata = await getAssociatedTokenAddress(new PublicKey(t.mint), owner);
                const account = await connection.getTokenAccountBalance(ata).catch(() => null);
                return account?.value.uiAmountString ?? "0";
              } catch {
                return "0";
              }
            })
          ),
          fetch(`/api/prices?chain=solana${extraParam ? `&extra=${extraParam}` : ""}`)
            .then((r) => (r.ok ? (r.json() as Promise<PricesResponse>) : null))
            .catch(() => null),
          fetch(`/api/tokens/logos?chain=solana&addresses=${logoMints}`)
            .then((r) => (r.ok ? (r.json() as Promise<LogosResponse>) : null))
            .catch(() => null),
        ]);

        if (cancelled) return;

        const solFormatted = (lamports / 1e9).toString();
        setBalances([
          {
            symbol: "SOL",
            name: "Solana",
            mint: "native",
            decimals: 9,
            formatted: solFormatted,
            logoURI: logos?.logos?.["native"] ?? null,
            ...priceFields(solFormatted, prices?.native ?? null),
          },
          ...tokens.map((t, i) => {
            const formatted = tokenResults[i];
            const price = prices?.tokens?.[t.mint.toLowerCase()] ?? null;
            return {
              symbol: t.symbol,
              name: t.name,
              mint: t.mint,
              decimals: t.decimals,
              formatted,
              logoURI: logos?.logos?.[t.mint] ?? null,
              ...priceFields(formatted, price),
            };
          }),
        ]);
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
  }, [address, JSON.stringify(customTokens)]);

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
