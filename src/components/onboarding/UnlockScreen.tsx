"use client";

import { useState } from "react";
import { useWallet } from "@/context/WalletContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function UnlockScreen() {
  const { unlock, resetWallet } = useWallet();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await unlock(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to unlock");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center px-4">
      <form onSubmit={handleUnlock} className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold">Welcome back</h1>
        <p className="mt-1.5 mb-6 text-sm text-ink-muted">Enter your password to unlock your wallet.</p>
        <div className="flex flex-col gap-3">
          <Input
            type="password"
            placeholder="Password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" disabled={busy}>
            {busy ? "Unlocking..." : "Unlock"}
          </Button>
        </div>

        <div className="mt-8 border-t border-border pt-4">
          {!confirmingReset ? (
            <button
              type="button"
              className="text-xs text-ink-faint hover:text-ink-muted"
              onClick={() => setConfirmingReset(true)}
            >
              Forgot password? Reset this device
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-warning">
                This erases the encrypted wallet stored in this browser. You'll need your recovery phrase to
                restore access — there is no other way to recover funds.
              </p>
              <div className="flex gap-2">
                <Button type="button" variant="danger" onClick={resetWallet}>
                  Erase & start over
                </Button>
                <Button type="button" variant="ghost" onClick={() => setConfirmingReset(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
