import { NextRequest, NextResponse } from "next/server";
import { erc20Abi, isAddress, type Address } from "viem";
import { fetchEvmTokenList, fetchSolanaTokenList, searchTokenList, type TokenListEntry } from "@/lib/tokenSearch";
import { getEvmPublicClient, type EvmChainId } from "@/lib/chains/evm";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chain = searchParams.get("chain");
  const q = searchParams.get("q")?.trim() ?? "";

  if (!q) return NextResponse.json({ results: [] });

  try {
    if (chain === "evm") {
      const chainId = Number(searchParams.get("chainId")) as EvmChainId;
      if (!chainId) return NextResponse.json({ error: "Missing chainId" }, { status: 400 });

      const list = await fetchEvmTokenList(chainId);
      const results = searchTokenList(list, q);

      if (results.length === 0 && isAddress(q)) {
        const onchain = await lookupEvmTokenOnChain(chainId, q);
        if (onchain) return NextResponse.json({ results: [onchain] });
      }

      return NextResponse.json({ results });
    }

    if (chain === "solana") {
      const list = await fetchSolanaTokenList();
      const results = searchTokenList(list, q);
      return NextResponse.json({ results });
    }

    return NextResponse.json({ error: "chain must be 'evm' or 'solana'" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Token search failed" }, { status: 502 });
  }
}

async function lookupEvmTokenOnChain(chainId: EvmChainId, address: string): Promise<TokenListEntry | null> {
  try {
    const client = getEvmPublicClient(chainId);
    const contract = { address: address as Address, abi: erc20Abi } as const;
    const [name, symbol, decimals] = await client.multicall({
      contracts: [
        { ...contract, functionName: "name" },
        { ...contract, functionName: "symbol" },
        { ...contract, functionName: "decimals" },
      ],
      allowFailure: false,
    });
    return { address: address.toLowerCase(), name: name as string, symbol: symbol as string, decimals: decimals as number };
  } catch {
    return null;
  }
}
