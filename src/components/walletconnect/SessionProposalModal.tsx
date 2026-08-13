"use client";

import { useState } from "react";
import { useWalletConnect } from "@/context/WalletConnectContext";
import { Button } from "@/components/ui/Button";

export function SessionProposalModal() {
  const { pendingProposal, approveProposal, rejectProposal } = useWalletConnect();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pendingProposal) return null;

  const { metadata } = pendingProposal.params.proposer;

  async function handleApprove() {
    setError(null);
    setBusy(true);
    try {
      await approveProposal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "This app requires features Ufinity Wallet doesn't support yet");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center">
      <div className="w-full max-w-sm rounded-t-2xl border border-border bg-bg p-5 sm:rounded-2xl">
        <div className="flex items-center gap-3">
          {metadata.icons[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={metadata.icons[0]} alt="" className="h-10 w-10 rounded-lg" />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-2 text-lg">🔗</div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{metadata.name || "Unknown app"}</p>
            <p className="truncate text-xs text-ink-faint">{metadata.url}</p>
          </div>
        </div>

        <p className="mt-4 text-sm text-ink-muted">
          wants to connect to your wallet. It will be able to view your address and request signatures and
          transactions — you'll approve each one individually.
        </p>

        {error && <p className="mt-3 text-sm text-danger">{error}</p>}

        <div className="mt-5 flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={busy} onClick={rejectProposal}>
            Reject
          </Button>
          <Button className="flex-1" disabled={busy} onClick={handleApprove}>
            {busy ? "Connecting..." : "Connect"}
          </Button>
        </div>
      </div>
    </div>
  );
}
