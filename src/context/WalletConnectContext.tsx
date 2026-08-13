"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { WalletKitTypes } from "@reown/walletkit";
import { buildApprovedNamespaces, getSdkError } from "@walletconnect/utils";
import { formatJsonRpcResult, formatJsonRpcError } from "@walletconnect/jsonrpc-utils";
import type { SessionTypes } from "@walletconnect/types";
import { getWalletKit, type WalletKitInstance } from "@/lib/walletconnect/client";
import { handleEip155Request, parseEip155ChainId, SUPPORTED_EIP155_EVENTS, SUPPORTED_EIP155_METHODS } from "@/lib/walletconnect/handlers";
import { EVM_CHAIN_LIST } from "@/lib/chains/evm";
import { useWallet } from "@/context/WalletContext";

type PendingRequest = WalletKitTypes.SessionRequest;

type WalletConnectContextValue = {
  ready: boolean;
  initError: string | null;
  sessions: SessionTypes.Struct[];
  pendingProposal: WalletKitTypes.SessionProposal | null;
  pendingRequest: PendingRequest | null;
  pair: (uri: string) => Promise<void>;
  approveProposal: () => Promise<void>;
  rejectProposal: () => Promise<void>;
  approveRequest: () => Promise<void>;
  rejectRequest: () => Promise<void>;
  disconnectSession: (topic: string) => Promise<void>;
};

const WalletConnectContext = createContext<WalletConnectContextValue | null>(null);

export function WalletConnectProvider({ children }: { children: ReactNode }) {
  const { accounts } = useWallet();
  const walletKitRef = useRef<WalletKitInstance | null>(null);
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SessionTypes.Struct[]>([]);
  const [pendingProposal, setPendingProposal] = useState<WalletKitTypes.SessionProposal | null>(null);
  const [pendingRequest, setPendingRequest] = useState<PendingRequest | null>(null);

  const refreshSessions = useCallback(() => {
    const wk = walletKitRef.current;
    if (!wk) return;
    setSessions(Object.values(wk.getActiveSessions()));
  }, []);

  useEffect(() => {
    if (!accounts) return;
    let cancelled = false;

    getWalletKit()
      .then((wk) => {
        if (cancelled) return;
        walletKitRef.current = wk;

        wk.on("session_proposal", (proposal: WalletKitTypes.SessionProposal) => setPendingProposal(proposal));
        wk.on("session_request", (request: WalletKitTypes.SessionRequest) => setPendingRequest(request));
        wk.on("session_delete", () => refreshSessions());

        refreshSessions();
        setReady(true);
      })
      .catch((err) => setInitError(err instanceof Error ? err.message : "Failed to initialize WalletConnect"));

    return () => {
      cancelled = true;
    };
  }, [accounts, refreshSessions]);

  const pair = useCallback(async (uri: string) => {
    const wk = walletKitRef.current;
    if (!wk) throw new Error("WalletConnect is not ready yet");
    await wk.pair({ uri: uri.trim() });
  }, []);

  const approveProposal = useCallback(async () => {
    const wk = walletKitRef.current;
    if (!wk || !pendingProposal || !accounts) return;
    try {
      const namespaces = buildApprovedNamespaces({
        proposal: pendingProposal.params,
        supportedNamespaces: {
          eip155: {
            chains: EVM_CHAIN_LIST.map((c) => `eip155:${c.id}`),
            methods: SUPPORTED_EIP155_METHODS,
            events: SUPPORTED_EIP155_EVENTS,
            accounts: EVM_CHAIN_LIST.map((c) => `eip155:${c.id}:${accounts.evmAddress}`),
          },
        },
      });
      await wk.approveSession({ id: pendingProposal.id, namespaces });
      refreshSessions();
    } finally {
      setPendingProposal(null);
    }
  }, [pendingProposal, accounts, refreshSessions]);

  const rejectProposal = useCallback(async () => {
    const wk = walletKitRef.current;
    if (!wk || !pendingProposal) return;
    await wk.rejectSession({ id: pendingProposal.id, reason: getSdkError("USER_REJECTED_METHODS") });
    setPendingProposal(null);
  }, [pendingProposal]);

  const approveRequest = useCallback(async () => {
    const wk = walletKitRef.current;
    if (!wk || !pendingRequest || !accounts) return;
    const { topic, id, params } = pendingRequest;
    const { request, chainId: caip2ChainId } = params;
    try {
      const chainId = parseEip155ChainId(caip2ChainId);
      if (!chainId) throw new Error(`Unsupported chain: ${caip2ChainId}`);
      const result = await handleEip155Request(accounts, chainId, request.method, request.params);
      await wk.respondSessionRequest({ topic, response: formatJsonRpcResult(id, result) });
    } catch (err) {
      await wk.respondSessionRequest({
        topic,
        response: formatJsonRpcError(id, err instanceof Error ? err.message : "Request failed"),
      });
    } finally {
      setPendingRequest(null);
    }
  }, [pendingRequest, accounts]);

  const rejectRequest = useCallback(async () => {
    const wk = walletKitRef.current;
    if (!wk || !pendingRequest) return;
    const { topic, id } = pendingRequest;
    await wk.respondSessionRequest({
      topic,
      response: formatJsonRpcError(id, getSdkError("USER_REJECTED").message),
    });
    setPendingRequest(null);
  }, [pendingRequest]);

  const disconnectSession = useCallback(
    async (topic: string) => {
      const wk = walletKitRef.current;
      if (!wk) return;
      await wk.disconnectSession({ topic, reason: getSdkError("USER_DISCONNECTED") });
      refreshSessions();
    },
    [refreshSessions]
  );

  const value = useMemo<WalletConnectContextValue>(
    () => ({
      ready,
      initError,
      sessions,
      pendingProposal,
      pendingRequest,
      pair,
      approveProposal,
      rejectProposal,
      approveRequest,
      rejectRequest,
      disconnectSession,
    }),
    [ready, initError, sessions, pendingProposal, pendingRequest, pair, approveProposal, rejectProposal, approveRequest, rejectRequest, disconnectSession]
  );

  return <WalletConnectContext.Provider value={value}>{children}</WalletConnectContext.Provider>;
}

export function useWalletConnect(): WalletConnectContextValue {
  const ctx = useContext(WalletConnectContext);
  if (!ctx) throw new Error("useWalletConnect must be used within a WalletConnectProvider");
  return ctx;
}
