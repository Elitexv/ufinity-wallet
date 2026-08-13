"use client";

import { useEffect, useMemo, useState } from "react";
import { VersionedTransaction } from "@solana/web3.js";
import type { DerivedAccounts } from "@/lib/wallet/hd";
import { SOLANA_TOKENS, SOL_MINT_PLACEHOLDER } from "@/lib/chains/solana";
import { getSolanaKeypair } from "@/lib/wallet/signers";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

type TokenOption = { symbol: string; mint: string; decimals: number };

const OPTIONS: TokenOption[] = [
  { symbol: "SOL", mint: SOL_MINT_PLACEHOLDER, decimals: 9 },
  ...SOLANA_TOKENS.map((t) => ({ symbol: t.symbol, mint: t.mint, decimals: t.decimals })),
];

export function SolanaSwapPanel({ accounts }: { accounts: DerivedAccounts }) {
  const [srcSymbol, setSrcSymbol] = useState(OPTIONS[0].symbol);
  const [dstSymbol, setDstSymbol] = useState(OPTIONS[1]?.symbol ?? OPTIONS[0].symbol);
  const [amount, setAmount] = useState("");
  const [order, setOrder] = useState<{ transaction: string | null; requestId: string; outAmount: string } | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const src = useMemo(() => OPTIONS.find((o) => o.symbol === srcSymbol) ?? OPTIONS[0], [srcSymbol]);
  const dst = useMemo(() => OPTIONS.find((o) => o.symbol === dstSymbol) ?? OPTIONS[1] ?? OPTIONS[0], [dstSymbol]);

  useEffect(() => {
    setOrder(null);
    setError(null);
    if (!amount || Number(amount) <= 0 || src.mint === dst.mint) return;
    let cancelled = false;
    setQuoting(true);
    const timeout = setTimeout(async () => {
      try {
        const amountBase = BigInt(Math.round(Number(amount) * 10 ** src.decimals)).toString();
        const res = await fetch(
          `/api/swap/solana/order?inputMint=${src.mint}&outputMint=${dst.mint}&amount=${amountBase}&taker=${accounts.solanaAddress}&slippageBps=100`
        );
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Quote failed");
        if (!cancelled) setOrder(body);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Quote failed");
      } finally {
        if (!cancelled) setQuoting(false);
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [amount, src, dst, accounts.solanaAddress]);

  function swapDirection() {
    setSrcSymbol(dstSymbol);
    setDstSymbol(srcSymbol);
  }

  async function handleSwap() {
    setError(null);
    setStatus(null);
    if (!order?.transaction) {
      setError("No route available for this swap");
      return;
    }
    setSwapping(true);
    try {
      const keypair = getSolanaKeypair(accounts);
      const tx = VersionedTransaction.deserialize(Buffer.from(order.transaction, "base64"));
      tx.sign([keypair]);
      const signedTransaction = Buffer.from(tx.serialize()).toString("base64");

      setStatus("Submitting swap...");
      const res = await fetch("/api/swap/solana/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signedTransaction, requestId: order.requestId }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Swap execution failed");

      setStatus(`Swap complete: ${body.signature}`);
      setAmount("");
      setOrder(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Swap failed");
      setStatus(null);
    } finally {
      setSwapping(false);
    }
  }

  return (
    <Card>
      <h2 className="text-sm font-medium text-ink-muted mb-4">Swap on Solana</h2>

      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <select
            className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm"
            value={srcSymbol}
            onChange={(e) => setSrcSymbol(e.target.value)}
          >
            {OPTIONS.map((o) => (
              <option key={o.mint} value={o.symbol}>
                {o.symbol}
              </option>
            ))}
          </select>
          <Input type="number" min="0" placeholder="0.0" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>

        <div className="flex justify-center">
          <button onClick={swapDirection} className="rounded-full border border-border p-1.5 text-ink-faint hover:text-ink-muted">
            ↓↑
          </button>
        </div>

        <div className="flex gap-2">
          <select
            className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm"
            value={dstSymbol}
            onChange={(e) => setDstSymbol(e.target.value)}
          >
            {OPTIONS.map((o) => (
              <option key={o.mint} value={o.symbol}>
                {o.symbol}
              </option>
            ))}
          </select>
          <div className="flex flex-1 items-center rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm text-ink-muted">
            {quoting ? "Fetching quote..." : order ? (Number(order.outAmount) / 10 ** dst.decimals).toString() : "0.0"}
          </div>
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {status && !error && <p className="mt-3 text-sm text-ink-muted">{status}</p>}

      <Button className="mt-4 w-full" disabled={swapping || !order?.transaction || src.mint === dst.mint} onClick={handleSwap}>
        {swapping ? "Swapping..." : "Swap"}
      </Button>
    </Card>
  );
}
