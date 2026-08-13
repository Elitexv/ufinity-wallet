import { NextRequest, NextResponse } from "next/server";
import { getAllowance, buildApproveTx } from "@/lib/swap/oneinch";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chainId = searchParams.get("chainId");
  const tokenAddress = searchParams.get("tokenAddress");
  const walletAddress = searchParams.get("walletAddress");

  if (!chainId || !tokenAddress || !walletAddress) {
    return NextResponse.json({ error: "Missing chainId, tokenAddress, or walletAddress" }, { status: 400 });
  }

  try {
    const allowance = await getAllowance(Number(chainId), tokenAddress, walletAddress);
    return NextResponse.json(allowance);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Allowance check failed" }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { chainId, tokenAddress, amount } = body as { chainId?: number; tokenAddress?: string; amount?: string };

  if (!chainId || !tokenAddress) {
    return NextResponse.json({ error: "Missing chainId or tokenAddress" }, { status: 400 });
  }

  try {
    const approveTx = await buildApproveTx(chainId, tokenAddress, amount);
    return NextResponse.json(approveTx);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Approve build failed" }, { status: 502 });
  }
}
