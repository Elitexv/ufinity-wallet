"use client";

import { useState } from "react";
import { useWallet } from "@/context/WalletContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

type Step = "welcome" | "create-password" | "show-mnemonic" | "confirm-mnemonic" | "import";

const MIN_PASSWORD_LENGTH = 8;

export function OnboardingFlow() {
  const { importWallet } = useWallet();
  const [step, setStep] = useState<Step>("welcome");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mnemonic, setMnemonic] = useState("");
  const [importedPhrase, setImportedPhrase] = useState("");
  const [confirmWords, setConfirmWords] = useState<{ index: number; value: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function startCreate() {
    setError(null);
    setStep("create-password");
  }

  async function handleCreatePassword() {
    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match");
      return;
    }
    setBusy(true);
    try {
      // Generate the mnemonic now but don't persist/encrypt it until the user
      // has confirmed they backed it up, so a lost tab doesn't strand them.
      const { generateMnemonic } = await import("@/lib/wallet/hd");
      const words = generateMnemonic();
      setMnemonic(words);
      const indices = pickRandomIndices(words.split(" ").length, 3);
      setConfirmWords(indices.map((index) => ({ index, value: "" })));
      setStep("show-mnemonic");
    } finally {
      setBusy(false);
    }
  }

  async function handleImport() {
    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match");
      return;
    }
    setBusy(true);
    try {
      await importWallet(importedPhrase, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  function pickRandomIndices(total: number, count: number): number[] {
    const indices = new Set<number>();
    while (indices.size < count) indices.add(Math.floor(Math.random() * total));
    return [...indices].sort((a, b) => a - b);
  }

  if (step === "welcome") {
    return (
      <Screen title="Ufinity Wallet" subtitle="Your keys, your crypto, on Ethereum, Base, Arbitrum, Polygon and Solana.">
        <div className="flex flex-col gap-3">
          <Button onClick={startCreate}>Create a new wallet</Button>
          <Button variant="secondary" onClick={() => setStep("import")}>
            Import an existing wallet
          </Button>
        </div>
        <p className="mt-6 text-xs text-ink-faint">
          This wallet runs entirely in your browser. Your recovery phrase and private keys are encrypted
          with your password and never leave this device.
        </p>
      </Screen>
    );
  }

  if (step === "create-password" || step === "import") {
    const isImport = step === "import";
    return (
      <Screen title={isImport ? "Import wallet" : "Create a password"} subtitle={isImport ? "Enter your 12-word recovery phrase" : "This encrypts your recovery phrase on this device"}>
        <div className="flex flex-col gap-3">
          {isImport && (
            <textarea
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint outline-none focus:border-accent/60 focus:ring-1 focus:ring-accent/40"
              rows={3}
              placeholder="word1 word2 word3 ..."
              value={importedPhrase}
              onChange={(e) => setImportedPhrase(e.target.value)}
            />
          )}
          <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Input
            type="password"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button disabled={busy} onClick={isImport ? handleImport : handleCreatePassword}>
            {busy ? "Working..." : "Continue"}
          </Button>
          <Button variant="ghost" onClick={() => setStep("welcome")}>
            Back
          </Button>
        </div>
      </Screen>
    );
  }

  if (step === "show-mnemonic") {
    const words = mnemonic.split(" ");
    return (
      <Screen title="Save your recovery phrase" subtitle="Write these 12 words down in order and store them somewhere safe.">
        <Card className="grid grid-cols-3 gap-2 select-none">
          {words.map((w, i) => (
            <div key={i} className="rounded-lg bg-surface-2 px-3 py-2 text-sm">
              <span className="text-ink-faint mr-1.5">{i + 1}.</span>
              {w}
            </div>
          ))}
        </Card>
        <p className="mt-3 text-xs text-warning">
          Anyone with this phrase can take your funds. Never share it or type it into a website.
        </p>
        <Button className="mt-4 w-full" onClick={() => setStep("confirm-mnemonic")}>
          I've saved it
        </Button>
      </Screen>
    );
  }

  // confirm-mnemonic
  return (
    <Screen title="Confirm your backup" subtitle="Enter the requested words to prove you saved your phrase.">
      <div className="flex flex-col gap-3">
        {confirmWords.map((c, i) => (
          <div key={c.index} className="flex items-center gap-3">
            <span className="w-16 text-sm text-ink-muted">Word #{c.index + 1}</span>
            <Input
              value={c.value}
              onChange={(e) => {
                const next = [...confirmWords];
                next[i] = { ...next[i], value: e.target.value };
                setConfirmWords(next);
              }}
            />
          </div>
        ))}
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button disabled={busy} onClick={() => finishCreate()}>
          {busy ? "Creating wallet..." : "Confirm & finish"}
        </Button>
      </div>
    </Screen>
  );

  async function finishCreate() {
    setError(null);
    const words = mnemonic.split(" ");
    const allCorrect = confirmWords.every((c) => c.value.trim().toLowerCase() === words[c.index]);
    if (!allCorrect) {
      setError("One or more words don't match your recovery phrase");
      return;
    }
    setBusy(true);
    try {
      await importWallet(mnemonic, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }
}

function Screen({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1.5 mb-6 text-sm text-ink-muted">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
