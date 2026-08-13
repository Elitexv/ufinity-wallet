"use client";

import { useState } from "react";
import { useWalletConnect } from "@/context/WalletConnectContext";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ConnectedSessionsList } from "@/components/walletconnect/ConnectedSessionsList";

function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return new URL(withScheme).toString();
  } catch {
    return null;
  }
}

export function BrowserTab() {
  const { ready, initError, pair } = useWalletConnect();
  const [urlInput, setUrlInput] = useState("");
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  const [wcUri, setWcUri] = useState("");
  const [pairing, setPairing] = useState(false);
  const [pairError, setPairError] = useState<string | null>(null);

  function openUrl() {
    const normalized = normalizeUrl(urlInput);
    setLoadedUrl(normalized);
  }

  async function handlePair() {
    setPairError(null);
    if (!wcUri.trim().startsWith("wc:")) {
      setPairError("That doesn't look like a WalletConnect URI (should start with \"wc:\")");
      return;
    }
    setPairing(true);
    try {
      await pair(wcUri);
      setWcUri("");
    } catch (err) {
      setPairError(err instanceof Error ? err.message : "Failed to pair");
    } finally {
      setPairing(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="text-sm font-medium text-ink-muted mb-3">Browser</h2>
        <div className="flex gap-2">
          <Input
            placeholder="Search or enter a dapp URL"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && openUrl()}
          />
          <Button variant="secondary" onClick={openUrl}>
            Go
          </Button>
        </div>

        {loadedUrl && (
          <div className="mt-3 overflow-hidden rounded-xl border border-border">
            <div className="flex items-center justify-between bg-surface px-3 py-1.5 text-xs text-ink-faint">
              <span className="truncate">{loadedUrl}</span>
              <a href={loadedUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-accent hover:text-accent-hover">
                Open in new tab ↗
              </a>
            </div>
            <iframe
              key={loadedUrl}
              src={loadedUrl}
              className="h-96 w-full bg-white"
              sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
            />
          </div>
        )}
        <p className="mt-2 text-xs text-ink-faint">
          Many dapps block being embedded in a frame — if a page won't load, use "Open in new tab."
        </p>
      </Card>

      <Card>
        <h2 className="text-sm font-medium text-ink-muted mb-2">Connect to a dapp</h2>
        <p className="text-xs text-ink-faint mb-3">
          On the dapp's site, click "Connect Wallet" → "WalletConnect" to get a connection code, then paste it
          here.
        </p>
        {initError ? (
          <p className="text-sm text-warning">{initError}</p>
        ) : (
          <div className="flex flex-col gap-2">
            <Input placeholder="wc:..." value={wcUri} onChange={(e) => setWcUri(e.target.value)} />
            {pairError && <p className="text-sm text-danger">{pairError}</p>}
            <Button disabled={!ready || pairing} onClick={handlePair}>
              {pairing ? "Connecting..." : "Connect"}
            </Button>
          </div>
        )}
      </Card>

      <ConnectedSessionsList />
    </div>
  );
}
