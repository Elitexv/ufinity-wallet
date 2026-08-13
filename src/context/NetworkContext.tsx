"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { EVM_CHAIN_LIST, type EvmChainId } from "@/lib/chains/evm";

const STORAGE_KEY = "ufinity.network.v1";
const DEFAULT_CHAIN_ID: EvmChainId = 1;

export type ChainKind = "evm" | "solana";

type NetworkContextValue = {
  chainKind: ChainKind;
  evmChainId: EvmChainId;
  setEvmChainId: (chainId: EvmChainId) => void;
  setSolana: () => void;
};

const NetworkContext = createContext<NetworkContextValue | null>(null);

function serialize(kind: ChainKind, evmChainId: EvmChainId): string {
  return kind === "solana" ? "solana" : `evm:${evmChainId}`;
}

function parse(stored: string | null): { kind: ChainKind; evmChainId: EvmChainId } {
  if (stored === "solana") return { kind: "solana", evmChainId: DEFAULT_CHAIN_ID };
  const match = stored?.match(/^evm:(\d+)$/);
  const chainId = match ? Number(match[1]) : NaN;
  if (EVM_CHAIN_LIST.some((c) => c.id === chainId)) {
    return { kind: "evm", evmChainId: chainId as EvmChainId };
  }
  return { kind: "evm", evmChainId: DEFAULT_CHAIN_ID };
}

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [chainKind, setChainKind] = useState<ChainKind>("evm");
  const [evmChainId, setEvmChainIdState] = useState<EvmChainId>(DEFAULT_CHAIN_ID);

  useEffect(() => {
    const { kind, evmChainId: storedChainId } = parse(localStorage.getItem(STORAGE_KEY));
    setChainKind(kind);
    setEvmChainIdState(storedChainId);
  }, []);

  const setEvmChainId = useCallback((chainId: EvmChainId) => {
    setChainKind("evm");
    setEvmChainIdState(chainId);
    localStorage.setItem(STORAGE_KEY, serialize("evm", chainId));
  }, []);

  const setSolana = useCallback(() => {
    setChainKind("solana");
    localStorage.setItem(STORAGE_KEY, serialize("solana", evmChainId));
  }, [evmChainId]);

  const value = useMemo(
    () => ({ chainKind, evmChainId, setEvmChainId, setSolana }),
    [chainKind, evmChainId, setEvmChainId, setSolana]
  );

  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>;
}

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error("useNetwork must be used within a NetworkProvider");
  return ctx;
}
