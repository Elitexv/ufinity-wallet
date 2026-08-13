import { createPublicClient, http, type Address } from "viem";
import { mainnet, base, arbitrum, polygon } from "viem/chains";

export type EvmChainId = 1 | 8453 | 42161 | 137;

export const EVM_CHAINS = {
  1: mainnet,
  8453: base,
  42161: arbitrum,
  137: polygon,
} as const;

export const EVM_CHAIN_LIST: { id: EvmChainId; name: string; symbol: string; icon: string }[] = [
  { id: 1, name: "Ethereum", symbol: "ETH", icon: "◈" },
  { id: 8453, name: "Base", symbol: "ETH", icon: "■" },
  { id: 42161, name: "Arbitrum", symbol: "ETH", icon: "▲" },
  { id: 137, name: "Polygon", symbol: "MATIC", icon: "⬢" },
];

// Per-chain RPC overrides (each chain needs its own endpoint — a single shared
// URL can't serve four different networks). Falls back to viem's public defaults,
// which are fine for light demo use but get rate-limited under real traffic.
const RPC_OVERRIDE_ENV: Record<EvmChainId, string | undefined> = {
  1: process.env.NEXT_PUBLIC_EVM_RPC_1,
  8453: process.env.NEXT_PUBLIC_EVM_RPC_8453,
  42161: process.env.NEXT_PUBLIC_EVM_RPC_42161,
  137: process.env.NEXT_PUBLIC_EVM_RPC_137,
};

export function getEvmRpcUrl(chainId: EvmChainId): string {
  return RPC_OVERRIDE_ENV[chainId] || EVM_CHAINS[chainId].rpcUrls.default.http[0];
}

export function getEvmPublicClient(chainId: EvmChainId) {
  const chain = EVM_CHAINS[chainId];
  return createPublicClient({ chain, transport: http(getEvmRpcUrl(chainId)) });
}

// Small curated ERC-20 token list per chain for balances + swap pickers.
// Addresses verified against Circle's official USDC address list and the
// 1inch public token list (tokens.1inch.io) — do not add entries here
// without cross-checking against an authoritative source first.
export const EVM_TOKENS: Record<EvmChainId, { symbol: string; name: string; address: Address; decimals: number }[]> = {
  1: [
    { symbol: "USDC", name: "USD Coin", address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
    { symbol: "USDT", name: "Tether USD", address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    { symbol: "WETH", name: "Wrapped Ether", address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", decimals: 18 },
  ],
  8453: [
    { symbol: "USDC", name: "USD Coin", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    { symbol: "WETH", name: "Wrapped Ether", address: "0x4200000000000000000000000000000000000006", decimals: 18 },
  ],
  42161: [
    // Note: no canonical "USDT" deployment on Arbitrum in the 1inch list (only
    // USDT0 and USDC.e bridged variants) — intentionally omitted rather than guessed.
    { symbol: "USDC", name: "USD Coin", address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
    { symbol: "WETH", name: "Wrapped Ether", address: "0x82aF49447D8a07e3bd95BD0d56f35241523fBab1", decimals: 18 },
  ],
  137: [
    { symbol: "USDC", name: "USD Coin", address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
    { symbol: "WMATIC", name: "Wrapped Matic", address: "0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270", decimals: 18 },
  ],
};

// Sentinel address 1inch/0x use to represent the chain's native asset.
export const NATIVE_TOKEN_ADDRESS: Address = "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";
