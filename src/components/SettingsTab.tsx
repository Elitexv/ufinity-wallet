"use client";

import { useState } from "react";
import { useWallet } from "@/context/WalletContext";
import { useNetwork } from "@/context/NetworkContext";
import { useTheme } from "@/context/ThemeContext";
import { EVM_CHAIN_LIST } from "@/lib/chains/evm";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

export function SettingsTab() {
  const { lock, resetWallet, revealMnemonic } = useWallet();
  const { chainKind, evmChainId, setEvmChainId, setSolana } = useNetwork();
  const { theme, setTheme } = useTheme();
  const [revealPassword, setRevealPassword] = useState("");
  const [revealed, setRevealed] = useState<string | null>(null);
  const [revealError, setRevealError] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  async function handleReveal() {
    setRevealError(null);
    try {
      const mnemonic = await revealMnemonic(revealPassword);
      setRevealed(mnemonic);
    } catch (err) {
      setRevealError(err instanceof Error ? err.message : "Failed to decrypt");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="text-sm font-medium text-ink-muted mb-2">Appearance</h2>
        <p className="text-xs text-ink-faint mb-3">Choose how Ufinity Wallet looks on this device.</p>
        <div className="grid grid-cols-2 gap-2">
          {(["dark", "light"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm capitalize transition-colors ${
                theme === t
                  ? "border-accent/60 bg-accent/10 text-accent"
                  : "border-border bg-surface text-ink-muted hover:border-ink-faint"
              }`}
            >
              {t === "dark" ? "🌙" : "☀️"} {t}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-medium text-ink-muted mb-2">Network</h2>
        <p className="text-xs text-ink-faint mb-3">
          The one active chain for Assets, Swap, and Send. Switching here changes the whole app.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {EVM_CHAIN_LIST.map((c) => (
            <button
              key={c.id}
              onClick={() => setEvmChainId(c.id)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                chainKind === "evm" && evmChainId === c.id
                  ? "border-accent/60 bg-accent/10 text-accent"
                  : "border-border bg-surface text-ink-muted hover:border-ink-faint"
              }`}
            >
              <span>{c.icon}</span>
              {c.name}
            </button>
          ))}
          <button
            onClick={setSolana}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
              chainKind === "solana"
                ? "border-accent/60 bg-accent/10 text-accent"
                : "border-border bg-surface text-ink-muted hover:border-ink-faint"
            }`}
          >
            <span>◎</span>
            Solana
          </button>
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-medium text-ink-muted mb-2">Session</h2>
        <p className="text-xs text-ink-faint mb-3">Lock the wallet to clear your keys from memory on this device.</p>
        <Button variant="secondary" onClick={lock}>
          Lock wallet
        </Button>
      </Card>

      <Card>
        <h2 className="text-sm font-medium text-ink-muted mb-2">Reveal recovery phrase</h2>
        <p className="text-xs text-ink-faint mb-3">
          Anyone who sees this phrase can steal your funds. Only reveal it in a private place.
        </p>
        {revealed ? (
          <div className="rounded-lg bg-surface-2 p-3 font-mono text-sm text-warning break-words select-none">
            {revealed}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Input
              type="password"
              placeholder="Password"
              value={revealPassword}
              onChange={(e) => setRevealPassword(e.target.value)}
            />
            {revealError && <p className="text-sm text-danger">{revealError}</p>}
            <Button variant="secondary" onClick={handleReveal}>
              Reveal
            </Button>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="text-sm font-medium text-danger mb-2">Danger zone</h2>
        {!confirmingReset ? (
          <Button variant="danger" onClick={() => setConfirmingReset(true)}>
            Reset wallet on this device
          </Button>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-warning">
              This deletes the encrypted wallet stored in this browser. You'll need your recovery phrase to
              restore it.
            </p>
            <div className="flex gap-2">
              <Button variant="danger" onClick={resetWallet}>
                Confirm reset
              </Button>
              <Button variant="ghost" onClick={() => setConfirmingReset(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
