import { NextRequest, NextResponse } from "next/server";
import { getOrder } from "@/lib/swap/jupiter";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const inputMint = searchParams.get("inputMint");
  const outputMint = searchParams.get("outputMint");
  const amount = searchParams.get("amount");
  const taker = searchParams.get("taker");
  const slippageBps = searchParams.get("slippageBps");

  if (!inputMint || !outputMint || !amount || !taker) {
    return NextResponse.json({ error: "Missing inputMint, outputMint, amount, or taker" }, { status: 400 });
  }

  try {
    const order = await getOrder({
      inputMint,
      outputMint,
      amount,
      taker,
      slippageBps: slippageBps ? Number(slippageBps) : undefined,
    });
    return NextResponse.json(order);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Order failed" }, { status: 502 });
  }
}
