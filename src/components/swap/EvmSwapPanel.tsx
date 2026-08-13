"use client";

import { useEffect, useMemo, useState } from "react";
import { formatUnits, parseUnits, type Address } from "viem";
import type { DerivedAccounts } from "@/lib/wallet/hd";
import { EVM_CHAIN_LIST, EVM_TOKENS, NATIVE_TOKEN_ADDRESS, type EvmChainId } from "@/lib/chains/evm";
import { getEvmWalletClient, getEvmPublicClient } from "@/lib/wallet/signers";
import { useNetwork } from "@/context/NetworkContext";
import { getCustomEvmTokens } from "@/lib/wallet/customTokens";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

type TokenOption = { symbol: string; address: Address; decimals: number };

function tokenOptions(chainId: EvmChainId): TokenOption[] {
  const chain = EVM_CHAIN_LIST.find((c) => c.id === chainId)!;
  const custom = getCustomEvmTokens(chainId);
  return [
    { symbol: chain.symbol, address: NATIVE_TOKEN_ADDRESS, decimals: 18 },
    ...EVM_TOKENS[chainId].map((t) => ({ symbol: t.symbol, address: t.address, decimals: t.decimals })),
    ...custom.map((t) => ({ symbol: t.symbol, address: t.address, decimals: t.decimals })),
  ];
}

export function EvmSwapPanel({ accounts }: { accounts: DerivedAccounts }) {
  const { evmChainId: chainId } = useNetwork();
  const options = useMemo(() => tokenOptions(chainId), [chainId]);
  const [srcSymbol, setSrcSymbol] = useState(options[0].symbol);
  const [dstSymbol, setDstSymbol] = useState(options[1]?.symbol ?? options[0].symbol);
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<{ dstAmount: string } | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const src = options.find((o) => o.symbol === srcSymbol) ?? options[0];
  const dst = options.find((o) => o.symbol === dstSymbol) ?? options[1] ?? options[0];

  useEffect(() => {
    setSrcSymbol(options[0].symbol);
    setDstSymbol(options[1]?.symbol ?? options[0].symbol);
    setQuote(null);
  }, [chainId, options]);

  useEffect(() => {
    setQuote(null);
    setError(null);
    if (!amount || Number(amount) <= 0 || src.address === dst.address) return;
    let cancelled = false;
    setQuoting(true);
    const timeout = setTimeout(async () => {
      try {
        const amountWei = parseUnits(amount, src.decimals).toString();
        const res = await fetch(
          `/api/swap/evm/quote?chainId=${chainId}&src=${src.address}&dst=${dst.address}&amount=${amountWei}`
        );
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Quote failed");
        if (!cancelled) setQuote({ dstAmount: body.dstAmount });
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
  }, [amount, src, dst, chainId]);

  function swapDirection() {
    setSrcSymbol(dstSymbol);
    setDstSymbol(srcSymbol);
  }

  async function handleSwap() {
    setError(null);
    setStatus(null);
    if (!amount || Number(amount) <= 0) return;
    setSwapping(true);
    try {
      const amountWei = parseUnits(amount, src.decimals).toString();
      const walletClient = getEvmWalletClient(accounts, chainId);
      const publicClient = getEvmPublicClient(chainId);

      if (src.address !== NATIVE_TOKEN_ADDRESS) {
        setStatus("Checking token allowance...");
        const allowanceRes = await fetch(
          `/api/swap/evm/allowance?chainId=${chainId}&tokenAddress=${src.address}&walletAddress=${accounts.evmAddress}`
        );
        const allowanceBody = await allowanceRes.json();
        if (!allowanceRes.ok) throw new Error(allowanceBody.error || "Allowance check failed");

        if (BigInt(allowanceBody.allowance) < BigInt(amountWei)) {
          setStatus("Approving token spend...");
          const approveRes = await fetch("/api/swap/evm/allowance", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chainId, tokenAddress: src.address }),
          });
          const approveTx = await approveRes.json();
          if (!approveRes.ok) throw new Error(approveTx.error || "Approve build failed");

          const approveHash = await walletClient.sendTransaction({
            to: approveTx.to,
            data: approveTx.data,
            value: BigInt(approveTx.value ?? 0),
          });
          setStatus("Waiting for approval confirmation...");
          await publicClient.waitForTransactionReceipt({ hash: approveHash });
        }
      }

      setStatus("Building swap transaction...");
      const swapRes = await fetch(
        `/api/swap/evm/build?chainId=${chainId}&src=${src.address}&dst=${dst.address}&amount=${amountWei}&from=${accounts.evmAddress}&slippage=1`
      );
      const swapBody = await swapRes.json();
      if (!swapRes.ok) throw new Error(swapBody.error || "Swap build failed");

      setStatus("Sending swap transaction...");
      const hash = await walletClient.sendTransaction({
        to: swapBody.tx.to,
        data: swapBody.tx.data,
        value: BigInt(swapBody.tx.value ?? 0),
      });

      setStatus("Waiting for confirmation...");
      await publicClient.waitForTransactionReceipt({ hash });
      setStatus(`Swap complete: ${hash}`);
      setAmount("");
      setQuote(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Swap failed");
      setStatus(null);
    } finally {
      setSwapping(false);
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-medium text-ink-muted">Swap on EVM</h2>
        <span className="rounded-lg bg-surface px-2 py-1 text-xs text-ink-faint">
          {EVM_CHAIN_LIST.find((c) => c.id === chainId)?.name}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <select
            className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm"
            value={srcSymbol}
            onChange={(e) => setSrcSymbol(e.target.value)}
          >
            {options.map((o) => (
              <option key={o.address} value={o.symbol}>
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
            {options.map((o) => (
              <option key={o.address} value={o.symbol}>
                {o.symbol}
              </option>
            ))}
          </select>
          <div className="flex flex-1 items-center rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm text-ink-muted">
            {quoting ? "Fetching quote..." : quote ? formatUnits(BigInt(quote.dstAmount), dst.decimals) : "0.0"}
          </div>
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {status && !error && <p className="mt-3 text-sm text-ink-muted">{status}</p>}

      <Button
        className="mt-4 w-full"
        disabled={swapping || !quote || src.address === dst.address}
        onClick={handleSwap}
      >
        {swapping ? "Swapping..." : "Swap"}
      </Button>
    </Card>
  );
}
