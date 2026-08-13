import type { EncryptedVault } from "./crypto";

const VAULT_KEY = "ufinity.vault.v1";

export function saveVault(vault: EncryptedVault): void {
  localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
}

export function loadVault(): EncryptedVault | null {
  const raw = localStorage.getItem(VAULT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as EncryptedVault;
  } catch {
    return null;
  }
}

export function hasVault(): boolean {
  return localStorage.getItem(VAULT_KEY) !== null;
}

export function clearVault(): void {
  localStorage.removeItem(VAULT_KEY);
}
