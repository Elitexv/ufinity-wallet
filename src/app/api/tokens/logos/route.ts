import { NextRequest, NextResponse } from "next/server";
import { getEvmLogos, getSolanaLogos } from "@/lib/tokenLogos";
import type { EvmChainId } from "@/lib/chains/evm";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chain = searchParams.get("chain");
  const addresses = (searchParams.get("addresses") ?? "").split(",").map((a) => a.trim()).filter(Boolean);

  if (addresses.length === 0) return NextResponse.json({ logos: {} });

  try {
    if (chain === "evm") {
      const chainId = Number(searchParams.get("chainId")) as EvmChainId;
      if (!chainId) return NextResponse.json({ error: "Missing chainId" }, { status: 400 });
      const logos = await getEvmLogos(chainId, addresses);
      return NextResponse.json({ logos });
    }

    if (chain === "solana") {
      const logos = await getSolanaLogos(addresses);
      return NextResponse.json({ logos });
    }

    return NextResponse.json({ error: "chain must be 'evm' or 'solana'" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Logo lookup failed" }, { status: 502 });
  }
}
