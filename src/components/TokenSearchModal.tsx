"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { TokenIcon } from "@/components/TokenIcon";

type SearchResult = { address: string; symbol: string; name: string; decimals: number; logoURI?: string };

export function TokenSearchModal({
  chainLabel,
  searchParams,
  onAdd,
  onClose,
}: {
  chainLabel: string;
  searchParams: string; // e.g. "chain=evm&chainId=1" or "chain=solana"
  onAdd: (token: SearchResult) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());

  useEffect(() => {
    setError(null);
    if (!query.trim()) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(`/api/tokens?${searchParams}&q=${encodeURIComponent(query.trim())}`);
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Search failed");
        if (!cancelled) setResults(body.results ?? []);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Search failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [query, searchParams]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-t-2xl border border-border bg-bg p-5 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-ink">Add token · {chainLabel}</h2>
          <button onClick={onClose} className="text-ink-faint hover:text-ink-muted text-sm">
            Close
          </button>
        </div>
        <Input
          autoFocus
          placeholder="Search name, symbol, or paste contract address"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="mt-3 max-h-72 overflow-y-auto">
          {loading && <p className="py-4 text-center text-sm text-ink-faint">Searching...</p>}
          {error && <p className="py-4 text-center text-sm text-danger">{error}</p>}
          {!loading && !error && query.trim() && results.length === 0 && (
            <p className="py-4 text-center text-sm text-ink-faint">No tokens found</p>
          )}
          <div className="flex flex-col divide-y divide-border">
            {results.map((r) => (
              <div key={r.address} className="flex items-center gap-3 py-2.5">
                <TokenIcon symbol={r.symbol} logoURI={r.logoURI} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{r.symbol}</p>
                  <p className="truncate text-xs text-ink-faint">{r.name}</p>
                </div>
                <Button
                  variant={added.has(r.address) ? "secondary" : "primary"}
                  className="px-3 py-1.5 text-xs"
                  disabled={added.has(r.address)}
                  onClick={() => {
                    onAdd(r);
                    setAdded((prev) => new Set(prev).add(r.address));
                  }}
                >
                  {added.has(r.address) ? "Added" : "Add"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
