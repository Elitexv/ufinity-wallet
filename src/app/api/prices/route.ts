import { NextRequest, NextResponse } from "next/server";
import {
  getNativeCoinPrices,
  getTokenPrices,
  COINGECKO_EVM_PLATFORM,
  COINGECKO_NATIVE_COIN_ID,
  COINGECKO_SOLANA_PLATFORM,
  COINGECKO_SOLANA_NATIVE_COIN_ID,
} from "@/lib/prices";
import { EVM_TOKENS, type EvmChainId } from "@/lib/chains/evm";
import { SOLANA_TOKENS } from "@/lib/chains/solana";

function parseExtra(searchParams: URLSearchParams): string[] {
  const raw = searchParams.get("extra");
  if (!raw) return [];
  return raw.split(",").map((a) => a.trim()).filter(Boolean);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chain = searchParams.get("chain");
  const extra = parseExtra(searchParams);

  try {
    if (chain === "evm") {
      const chainId = Number(searchParams.get("chainId")) as EvmChainId;
      const platform = COINGECKO_EVM_PLATFORM[chainId];
      const nativeCoinId = COINGECKO_NATIVE_COIN_ID[chainId];
      if (!platform || !nativeCoinId) {
        return NextResponse.json({ error: "Unsupported chainId" }, { status: 400 });
      }
      const tokenAddresses = [...new Set([...EVM_TOKENS[chainId].map((t) => t.address), ...extra])];

      const [nativePrices, tokenPrices] = await Promise.all([
        getNativeCoinPrices([nativeCoinId]),
        getTokenPrices(platform, tokenAddresses),
      ]);

      return NextResponse.json({
        native: nativePrices[nativeCoinId] ?? null,
        tokens: tokenPrices,
      });
    }

    if (chain === "solana") {
      const mints = [...new Set([...SOLANA_TOKENS.map((t) => t.mint), ...extra])];
      const [nativePrices, tokenPrices] = await Promise.all([
        getNativeCoinPrices([COINGECKO_SOLANA_NATIVE_COIN_ID]),
        getTokenPrices(COINGECKO_SOLANA_PLATFORM, mints),
      ]);
      return NextResponse.json({
        native: nativePrices[COINGECKO_SOLANA_NATIVE_COIN_ID] ?? null,
        tokens: tokenPrices,
      });
    }

    return NextResponse.json({ error: "chain must be 'evm' or 'solana'" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Price lookup failed" }, { status: 502 });
  }
}
