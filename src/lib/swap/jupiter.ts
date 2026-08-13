// Server-side helper for the Jupiter Swap API v2 (Solana).
// Keyless access works at 0.5 req/s; set JUPITER_API_KEY for higher limits
// (https://portal.jup.ag). Docs: https://developers.jup.ag/docs/swap/order-and-execute

const JUPITER_API_BASE = "https://api.jup.ag/swap/v2";

function authHeaders(): HeadersInit {
  const apiKey = process.env.JUPITER_API_KEY;
  return apiKey ? { "x-api-key": apiKey } : {};
}

export async function getOrder(params: {
  inputMint: string;
  outputMint: string;
  amount: string;
  taker: string;
  slippageBps?: number;
}) {
  const url = new URL(`${JUPITER_API_BASE}/order`);
  url.searchParams.set("inputMint", params.inputMint);
  url.searchParams.set("outputMint", params.outputMint);
  url.searchParams.set("amount", params.amount);
  url.searchParams.set("taker", params.taker);
  if (params.slippageBps !== undefined) url.searchParams.set("slippageBps", String(params.slippageBps));

  const res = await fetch(url.toString(), { headers: { Accept: "application/json", ...authHeaders() }, cache: "no-store" });
  const body = await res.json();
  if (!res.ok || body.errorMessage) {
    throw new Error(body?.errorMessage || `Jupiter order error (${res.status})`);
  }
  return body as {
    transaction: string | null;
    requestId: string;
    outAmount: string;
    router: string;
  };
}

export async function executeOrder(signedTransaction: string, requestId: string) {
  const res = await fetch(`${JUPITER_API_BASE}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ signedTransaction, requestId }),
  });
  const body = await res.json();
  if (!res.ok || body.status === "Failed") {
    throw new Error(body?.error || `Jupiter execute error (${res.status})`);
  }
  return body as { status: string; signature: string };
}
