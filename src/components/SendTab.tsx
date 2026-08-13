"use client";

import { useState } from "react";
import { isAddress, parseEther } from "viem";
import { PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import type { DerivedAccounts } from "@/lib/wallet/hd";
import { EVM_CHAIN_LIST } from "@/lib/chains/evm";
import { getEvmWalletClient, getEvmPublicClient, getSolanaKeypair } from "@/lib/wallet/signers";
import { getSolanaConnection } from "@/lib/chains/solana";
import { useNetwork } from "@/context/NetworkContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

export function SendTab({ accounts }: { accounts: DerivedAccounts }) {
  const { chainKind } = useNetwork();

  return chainKind === "evm" ? <EvmSend accounts={accounts} /> : <SolanaSend accounts={accounts} />;
}

function EvmSend({ accounts }: { accounts: DerivedAccounts }) {
  const { evmChainId: chainId } = useNetwork();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    setError(null);
    setStatus(null);
    if (!isAddress(to)) {
      setError("Enter a valid EVM address");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      setError("Enter an amount");
      return;
    }
    setBusy(true);
    try {
      const walletClient = getEvmWalletClient(accounts, chainId);
      const publicClient = getEvmPublicClient(chainId);
      setStatus("Sending...");
      const hash = await walletClient.sendTransaction({ to, value: parseEther(amount) });
      setStatus("Waiting for confirmation...");
      await publicClient.waitForTransactionReceipt({ hash });
      setStatus(`Sent: ${hash}`);
      setTo("");
      setAmount("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setBusy(false);
    }
  }

  const chain = EVM_CHAIN_LIST.find((c) => c.id === chainId)!;

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-medium text-ink-muted">Send {chain.symbol}</h2>
        <span className="rounded-lg bg-surface px-2 py-1 text-xs text-ink-faint">{chain.name}</span>
      </div>
      <div className="flex flex-col gap-3">
        <Input placeholder="Recipient address (0x...)" value={to} onChange={(e) => setTo(e.target.value)} />
        <Input type="number" min="0" placeholder={`Amount in ${chain.symbol}`} value={amount} onChange={(e) => setAmount(e.target.value)} />
        {error && <p className="text-sm text-danger">{error}</p>}
        {status && !error && <p className="text-sm text-ink-muted break-all">{status}</p>}
        <Button disabled={busy} onClick={handleSend}>
          {busy ? "Sending..." : `Send ${chain.symbol}`}
        </Button>
      </div>
    </Card>
  );
}

function SolanaSend({ accounts }: { accounts: DerivedAccounts }) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    setError(null);
    setStatus(null);
    let recipient: PublicKey;
    try {
      recipient = new PublicKey(to);
    } catch {
      setError("Enter a valid Solana address");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      setError("Enter an amount");
      return;
    }
    setBusy(true);
    try {
      const connection = getSolanaConnection();
      const keypair = getSolanaKeypair(accounts);
      const tx = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: keypair.publicKey,
          toPubkey: recipient,
          lamports: Math.round(Number(amount) * 1e9),
        })
      );
      setStatus("Sending...");
      const signature = await sendAndConfirmTransaction(connection, tx, [keypair]);
      setStatus(`Sent: ${signature}`);
      setTo("");
      setAmount("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="text-sm font-medium text-ink-muted mb-4">Send SOL</h2>
      <div className="flex flex-col gap-3">
        <Input placeholder="Recipient address" value={to} onChange={(e) => setTo(e.target.value)} />
        <Input type="number" min="0" placeholder="Amount in SOL" value={amount} onChange={(e) => setAmount(e.target.value)} />
        {error && <p className="text-sm text-danger">{error}</p>}
        {status && !error && <p className="text-sm text-ink-muted break-all">{status}</p>}
        <Button disabled={busy} onClick={handleSend}>
          {busy ? "Sending..." : "Send SOL"}
        </Button>
      </div>
    </Card>
  );
}
