"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { encryptSecret, decryptSecret } from "@/lib/wallet/crypto";
import { saveVault, loadVault, hasVault as vaultExists, clearVault } from "@/lib/wallet/storage";
import { isValidMnemonic, deriveAccountsFromMnemonic, type DerivedAccounts } from "@/lib/wallet/hd";

type WalletStatus = "loading" | "no-wallet" | "locked" | "unlocked";

type WalletContextValue = {
  status: WalletStatus;
  accounts: DerivedAccounts | null;
  importWallet: (mnemonic: string, password: string) => Promise<void>;
  unlock: (password: string) => Promise<void>;
  lock: () => void;
  resetWallet: () => void;
  revealMnemonic: (password: string) => Promise<string>;
};

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>("loading");
  const [accounts, setAccounts] = useState<DerivedAccounts | null>(null);

  // Deferred to a client-only effect so SSR and the first client render both
  // paint "loading" (localStorage isn't available on the server).
  useEffect(() => {
    setStatus(vaultExists() ? "locked" : "no-wallet");
  }, []);

  const importWallet = useCallback(async (mnemonic: string, password: string) => {
    const normalized = mnemonic.trim().toLowerCase();
    if (!isValidMnemonic(normalized)) {
      throw new Error("That recovery phrase doesn't look valid. Check the words and try again.");
    }
    const vault = await encryptSecret(normalized, password);
    saveVault(vault);
    setAccounts(deriveAccountsFromMnemonic(normalized));
    setStatus("unlocked");
  }, []);

  const unlock = useCallback(async (password: string) => {
    const vault = loadVault();
    if (!vault) throw new Error("No wallet found on this device");
    const mnemonic = await decryptSecret(vault, password);
    setAccounts(deriveAccountsFromMnemonic(mnemonic));
    setStatus("unlocked");
  }, []);

  const lock = useCallback(() => {
    setAccounts(null);
    setStatus("locked");
  }, []);

  const resetWallet = useCallback(() => {
    clearVault();
    setAccounts(null);
    setStatus("no-wallet");
  }, []);

  const revealMnemonic = useCallback(async (password: string) => {
    const vault = loadVault();
    if (!vault) throw new Error("No wallet found on this device");
    return decryptSecret(vault, password);
  }, []);

  const value = useMemo<WalletContextValue>(
    () => ({ status, accounts, importWallet, unlock, lock, resetWallet, revealMnemonic }),
    [status, accounts, importWallet, unlock, lock, resetWallet, revealMnemonic]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within a WalletProvider");
  return ctx;
}
