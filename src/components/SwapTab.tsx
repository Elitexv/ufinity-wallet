"use client";

import type { DerivedAccounts } from "@/lib/wallet/hd";
import { useNetwork } from "@/context/NetworkContext";
import { EvmSwapPanel } from "@/components/swap/EvmSwapPanel";
import { SolanaSwapPanel } from "@/components/swap/SolanaSwapPanel";

export function SwapTab({ accounts }: { accounts: DerivedAccounts }) {
  const { chainKind } = useNetwork();

  return chainKind === "evm" ? <EvmSwapPanel accounts={accounts} /> : <SolanaSwapPanel accounts={accounts} />;
}
