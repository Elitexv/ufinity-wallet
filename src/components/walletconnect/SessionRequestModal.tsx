"use client";

import { useState } from "react";
import { hexToString, isHex, formatEther } from "viem";
import { useWalletConnect } from "@/context/WalletConnectContext";
import { parseEip155ChainId } from "@/lib/walletconnect/handlers";
import { EVM_CHAIN_LIST } from "@/lib/chains/evm";
import { Button } from "@/components/ui/Button";

export function SessionRequestModal() {
  const { pendingRequest, sessions, approveRequest, rejectRequest } = useWalletConnect();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pendingRequest) return null;

  const { topic, params } = pendingRequest;
  const { request, chainId: caip2ChainId } = params;
  const session = sessions.find((s) => s.topic === topic);
  const chainId = parseEip155ChainId(caip2ChainId);
  const chainName = EVM_CHAIN_LIST.find((c) => c.id === chainId)?.name ?? caip2ChainId;

  async function handleApprove() {
    setError(null);
    setBusy(true);
    try {
      await approveRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center">
      <div className="w-full max-w-sm rounded-t-2xl border border-border bg-bg p-5 sm:rounded-2xl">
        <p className="text-xs text-ink-faint">{session?.peer.metadata.name ?? "Connected app"}</p>
        <h2 className="mt-0.5 text-sm font-medium text-ink">{describeMethod(request.method)}</h2>
        <p className="text-xs text-ink-faint">{chainName}</p>

        <div className="mt-3 max-h-56 overflow-y-auto rounded-lg bg-surface p-3">
          <RequestDetails method={request.method} params={request.params} />
        </div>

        <p className="mt-3 text-xs text-warning">Only approve requests you understand and trust.</p>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}

        <div className="mt-4 flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={busy} onClick={rejectRequest}>
            Reject
          </Button>
          <Button className="flex-1" disabled={busy} onClick={handleApprove}>
            {busy ? "Working..." : "Approve"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function describeMethod(method: string): string {
  switch (method) {
    case "personal_sign":
    case "eth_sign":
      return "Sign message";
    case "eth_signTypedData":
    case "eth_signTypedData_v3":
    case "eth_signTypedData_v4":
      return "Sign typed data";
    case "eth_sendTransaction":
      return "Send transaction";
    case "wallet_switchEthereumChain":
      return "Switch network";
    default:
      return method;
  }
}

function RequestDetails({ method, params }: { method: string; params: unknown[] }) {
  if (method === "personal_sign" || method === "eth_sign") {
    const raw = method === "personal_sign" ? (params[0] as string) : (params[1] as string);
    const decoded = isHex(raw) ? safeHexToString(raw) : raw;
    return <p className="whitespace-pre-wrap break-words text-xs text-ink-muted">{decoded}</p>;
  }

  if (method === "eth_sendTransaction") {
    const tx = params[0] as { to?: string; value?: string; data?: string };
    return (
      <div className="space-y-1.5 text-xs text-ink-muted">
        <Row label="To" value={tx.to ?? "—"} />
        <Row label="Value" value={tx.value ? `${formatEther(BigInt(tx.value))} ETH` : "0 ETH"} />
        <Row label="Data" value={tx.data && tx.data !== "0x" ? `${tx.data.slice(0, 42)}...` : "none"} />
      </div>
    );
  }

  if (method.startsWith("eth_signTypedData")) {
    try {
      const parsed = JSON.parse(params[1] as string);
      return <pre className="whitespace-pre-wrap break-words text-[11px] text-ink-muted">{JSON.stringify(parsed.message, null, 2)}</pre>;
    } catch {
      return <p className="text-xs text-ink-muted">Typed data request</p>;
    }
  }

  return <pre className="whitespace-pre-wrap break-words text-[11px] text-ink-muted">{JSON.stringify(params, null, 2)}</pre>;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-ink-faint">{label}</span>
      <span className="truncate text-right">{value}</span>
    </div>
  );
}

function safeHexToString(hex: string): string {
  try {
    return hexToString(hex as `0x${string}`);
  } catch {
    return hex;
  }
}
