import { NextRequest, NextResponse } from "next/server";
import { buildSwapTx } from "@/lib/swap/oneinch";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chainId = searchParams.get("chainId");
  const src = searchParams.get("src");
  const dst = searchParams.get("dst");
  const amount = searchParams.get("amount");
  const from = searchParams.get("from");
  const slippage = searchParams.get("slippage") ?? "1";

  if (!chainId || !src || !dst || !amount || !from) {
    return NextResponse.json({ error: "Missing chainId, src, dst, amount, or from" }, { status: 400 });
  }

  try {
    const swap = await buildSwapTx(Number(chainId), { src, dst, amount, from, slippage });
    return NextResponse.json(swap);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Swap build failed" }, { status: 502 });
  }
}
