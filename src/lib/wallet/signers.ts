import { privateKeyToAccount } from "viem/accounts";
import { createWalletClient, http } from "viem";
import { Keypair } from "@solana/web3.js";
import type { DerivedAccounts } from "./hd";
import { EVM_CHAINS, getEvmPublicClient, getEvmRpcUrl, type EvmChainId } from "@/lib/chains/evm";

export function getEvmWalletClient(accounts: DerivedAccounts, chainId: EvmChainId) {
  const account = privateKeyToAccount(accounts.evmPrivateKey);
  const chain = EVM_CHAINS[chainId];
  return createWalletClient({ account, chain, transport: http(getEvmRpcUrl(chainId)) });
}

export function getEvmAccount(accounts: DerivedAccounts) {
  return privateKeyToAccount(accounts.evmPrivateKey);
}

export { getEvmPublicClient };

export function getSolanaKeypair(accounts: DerivedAccounts): Keypair {
  return Keypair.fromSecretKey(accounts.solanaSecretKey);
}
