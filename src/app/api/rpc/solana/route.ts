import { NextRequest, NextResponse } from "next/server";

// Public Solana RPC endpoints (api.mainnet-beta.solana.com in particular) reject
// requests carrying a browser Origin header with 403s. Proxying server-side
// avoids that entirely since the outbound request here has no browser origin.
const SOLANA_RPC_TARGET = process.env.SOLANA_RPC_URL || "https://solana-rpc.publicnode.com";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const res = await fetch(SOLANA_RPC_TARGET, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    cache: "no-store",
  });
  const text = await res.text();
  return new NextResponse(text, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}
