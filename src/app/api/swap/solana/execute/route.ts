import { NextRequest, NextResponse } from "next/server";
import { executeOrder } from "@/lib/swap/jupiter";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { signedTransaction, requestId } = body as { signedTransaction?: string; requestId?: string };

  if (!signedTransaction || !requestId) {
    return NextResponse.json({ error: "Missing signedTransaction or requestId" }, { status: 400 });
  }

  try {
    const result = await executeOrder(signedTransaction, requestId);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Execute failed" }, { status: 502 });
  }
}
