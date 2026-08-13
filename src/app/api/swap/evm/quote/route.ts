import { NextRequest, NextResponse } from "next/server";
import { getQuote } from "@/lib/swap/oneinch";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chainId = searchParams.get("chainId");
  const src = searchParams.get("src");
  const dst = searchParams.get("dst");
  const amount = searchParams.get("amount");

  if (!chainId || !src || !dst || !amount) {
    return NextResponse.json({ error: "Missing chainId, src, dst, or amount" }, { status: 400 });
  }

  try {
    const quote = await getQuote(Number(chainId), src, dst, amount);
    return NextResponse.json(quote);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Quote failed" }, { status: 502 });
  }
}
