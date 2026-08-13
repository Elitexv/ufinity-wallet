import type { Address } from "viem";
import type { EvmChainId } from "@/lib/chains/evm";

export type CustomEvmToken = { symbol: string; name: string; address: Address; decimals: number };
export type CustomSolanaToken = { symbol: string; name: string; mint: string; decimals: number };

const EVM_KEY_PREFIX = "ufinity.customTokens.evm.";
const SOLANA_KEY = "ufinity.customTokens.solana.v1";

export function getCustomEvmTokens(chainId: EvmChainId): CustomEvmToken[] {
  const raw = localStorage.getItem(`${EVM_KEY_PREFIX}${chainId}`);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as CustomEvmToken[];
  } catch {
    return [];
  }
}

export function addCustomEvmToken(chainId: EvmChainId, token: CustomEvmToken): void {
  const existing = getCustomEvmTokens(chainId);
  if (existing.some((t) => t.address.toLowerCase() === token.address.toLowerCase())) return;
  localStorage.setItem(`${EVM_KEY_PREFIX}${chainId}`, JSON.stringify([...existing, token]));
}

export function removeCustomEvmToken(chainId: EvmChainId, address: string): void {
  const existing = getCustomEvmTokens(chainId);
  localStorage.setItem(
    `${EVM_KEY_PREFIX}${chainId}`,
    JSON.stringify(existing.filter((t) => t.address.toLowerCase() !== address.toLowerCase()))
  );
}

export function getCustomSolanaTokens(): CustomSolanaToken[] {
  const raw = localStorage.getItem(SOLANA_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as CustomSolanaToken[];
  } catch {
    return [];
  }
}

export function addCustomSolanaToken(token: CustomSolanaToken): void {
  const existing = getCustomSolanaTokens();
  if (existing.some((t) => t.mint === token.mint)) return;
  localStorage.setItem(SOLANA_KEY, JSON.stringify([...existing, token]));
}

export function removeCustomSolanaToken(mint: string): void {
  const existing = getCustomSolanaTokens();
  localStorage.setItem(SOLANA_KEY, JSON.stringify(existing.filter((t) => t.mint !== mint)));
}
