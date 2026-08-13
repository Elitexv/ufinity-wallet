"use client";

import { useEffect, useMemo, useState } from "react";
import type { DerivedAccounts } from "@/lib/wallet/hd";
import { useEvmBalances, type TokenBalance } from "@/hooks/useEvmBalances";
import { useSolanaBalances, type SolanaBalance } from "@/hooks/useSolanaBalances";
import { EVM_CHAIN_LIST } from "@/lib/chains/evm";
import { useNetwork } from "@/context/NetworkContext";
import {
  getCustomEvmTokens,
  addCustomEvmToken,
  getCustomSolanaTokens,
  addCustomSolanaToken,
} from "@/lib/wallet/customTokens";
import { Card } from "@/components/ui/Card";
import { AddressPill } from "@/components/AddressPill";
import { TokenSearchModal } from "@/components/TokenSearchModal";
import { TokenIcon } from "@/components/TokenIcon";

type Row = {
  key: string;
  symbol: string;
  name: string;
  formatted: string;
  usdPrice: number | null;
  usdValue: number | null;
  change24h: number | null;
  logoURI: string | null;
};

export function AssetsTab({ accounts }: { accounts: DerivedAccounts }) {
  const { chainKind, evmChainId } = useNetwork();
  const [addingToken, setAddingToken] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [customEvmTokens, setCustomEvmTokens] = useState(() => getCustomEvmTokens(evmChainId));
  const [customSolanaTokens, setCustomSolanaTokens] = useState(() => getCustomSolanaTokens());

  useEffect(() => setCustomEvmTokens(getCustomEvmTokens(evmChainId)), [evmChainId, refreshTick]);
  useEffect(() => setCustomSolanaTokens(getCustomSolanaTokens()), [refreshTick]);

  // Only the active chain's address is passed in, so the inactive hook's
  // effect no-ops instead of firing balance/price requests in the background.
  const evm = useEvmBalances(chainKind === "evm" ? accounts.evmAddress : undefined, evmChainId, customEvmTokens);
  const sol = useSolanaBalances(chainKind === "solana" ? accounts.solanaAddress : undefined, customSolanaTokens);

  const rows: Row[] = useMemo(
    () => (chainKind === "evm" ? evm.balances.map(toRow) : sol.balances.map(toRow)),
    [chainKind, evm.balances, sol.balances]
  );
  const loading = chainKind === "evm" ? evm.loading : sol.loading;
  const error = chainKind === "evm" ? evm.error : sol.error;

  const totalUsd = useMemo(() => {
    if (rows.length === 0 || rows.every((r) => r.usdValue === null)) return null;
    return rows.reduce((sum, r) => sum + (r.usdValue ?? 0), 0);
  }, [rows]);

  const chainLabel = chainKind === "evm" ? EVM_CHAIN_LIST.find((c) => c.id === evmChainId)?.name ?? "EVM" : "Solana";
  const address = chainKind === "evm" ? accounts.evmAddress : accounts.solanaAddress;

  return (
    <div className="flex flex-col gap-6">
      <Card className="bg-gradient-to-br from-accent/10 to-transparent">
        <p className="text-xs text-ink-muted">Portfolio value · {chainLabel}</p>
        <p className="mt-1 text-3xl font-semibold tabular-nums">
          {totalUsd === null ? (loading ? "Loading..." : "—") : formatUsd(totalUsd)}
        </p>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-ink-muted">{chainLabel}</h2>
          <button className="text-xs text-accent hover:text-accent-hover" onClick={() => setAddingToken(true)}>
            + Add token
          </button>
        </div>
        <AddressPill address={address} />
        <BalanceList loading={loading} error={error} rows={rows} />
      </Card>

      {addingToken && chainKind === "evm" && (
        <TokenSearchModal
          chainLabel={chainLabel}
          searchParams={`chain=evm&chainId=${evmChainId}`}
          onClose={() => setAddingToken(false)}
          onAdd={(t) => {
            addCustomEvmToken(evmChainId, { symbol: t.symbol, name: t.name, address: t.address as `0x${string}`, decimals: t.decimals });
            setRefreshTick((n) => n + 1);
          }}
        />
      )}
      {addingToken && chainKind === "solana" && (
        <TokenSearchModal
          chainLabel="Solana"
          searchParams="chain=solana"
          onClose={() => setAddingToken(false)}
          onAdd={(t) => {
            addCustomSolanaToken({ symbol: t.symbol, name: t.name, mint: t.address, decimals: t.decimals });
            setRefreshTick((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}

function toRow(b: TokenBalance | SolanaBalance): Row {
  const key = "address" in b ? b.address : b.mint;
  return {
    key,
    symbol: b.symbol,
    name: b.name,
    formatted: b.formatted,
    usdPrice: b.usdPrice,
    usdValue: b.usdValue,
    change24h: b.change24h,
    logoURI: b.logoURI,
  };
}

function BalanceList({ loading, error, rows }: { loading: boolean; error: string | null; rows: Row[] }) {
  if (loading) return <SkeletonRows />;
  if (error) return <p className="mt-3 text-sm text-danger">{error}</p>;
  return (
    <div className="mt-3 flex flex-col divide-y divide-border">
      {rows.map((r) => (
        <div key={r.key} className="flex items-center gap-3 py-3">
          <TokenIcon symbol={r.symbol} logoURI={r.logoURI} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{r.symbol}</p>
            <p className="truncate text-xs text-ink-faint">
              {r.usdPrice !== null ? formatUsd(r.usdPrice) : "—"}
              {r.change24h !== null && (
                <span className={r.change24h >= 0 ? "text-success ml-1.5" : "text-danger ml-1.5"}>
                  {r.change24h >= 0 ? "+" : ""}
                  {r.change24h.toFixed(2)}%
                </span>
              )}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm">{formatAmount(r.formatted)}</p>
            <p className="text-xs text-ink-faint">{r.usdValue !== null ? formatUsd(r.usdValue) : "—"}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="mt-3 flex flex-col divide-y divide-border">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 py-3 animate-pulse">
          <div className="h-8 w-8 rounded-full bg-surface-2" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-16 rounded bg-surface-2" />
            <div className="h-2.5 w-12 rounded bg-surface-2" />
          </div>
          <div className="space-y-1.5 text-right">
            <div className="ml-auto h-3 w-14 rounded bg-surface-2" />
            <div className="ml-auto h-2.5 w-10 rounded bg-surface-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function formatAmount(value: string): string {
  const n = Number(value);
  if (Number.isNaN(n)) return value;
  return n.toLocaleString(undefined, { maximumFractionDigits: 6 });
}

function formatUsd(value: number): string {
  return value.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: value < 1 ? 4 : 2 });
}
