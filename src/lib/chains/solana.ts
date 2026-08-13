import { Connection } from "@solana/web3.js";

// Public Solana RPCs (including the default cluster endpoint) reject direct
// browser requests with a 403. Route through our own /api/rpc/solana proxy by
// default; NEXT_PUBLIC_SOLANA_RPC_OVERRIDE can point at a provider (Helius,
// QuickNode, etc.) that supports browser CORS directly, skipping the proxy.
export function getSolanaConnection(): Connection {
  const override = process.env.NEXT_PUBLIC_SOLANA_RPC_OVERRIDE;
  const endpoint = override || `${window.location.origin}/api/rpc/solana`;
  return new Connection(endpoint, "confirmed");
}

// Verified against the 1inch public token list (tokens.1inch.io/v1.2/501).
export const SOLANA_TOKENS: { symbol: string; name: string; mint: string; decimals: number }[] = [
  { symbol: "USDC", name: "USD Coin", mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals: 6 },
  { symbol: "USDT", name: "Tether USD", mint: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", decimals: 6 },
];

export const SOL_MINT_PLACEHOLDER = "So11111111111111111111111111111111111111112"; // wrapped SOL, used by Jupiter for native SOL
