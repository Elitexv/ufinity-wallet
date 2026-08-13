import * as bip39 from "bip39";
import { derivePath } from "ed25519-hd-key";
import { Keypair } from "@solana/web3.js";
import { mnemonicToAccount } from "viem/accounts";
import { HDKey } from "@scure/bip32";
import type { Address } from "viem";

export const EVM_DERIVATION_PATH = "m/44'/60'/0'/0/0";
export const SOLANA_DERIVATION_PATH = "m/44'/501'/0'/0'";

export function generateMnemonic(): string {
  return bip39.generateMnemonic(128); // 12 words
}

export function isValidMnemonic(mnemonic: string): boolean {
  return bip39.validateMnemonic(mnemonic.trim().toLowerCase());
}

export type DerivedAccounts = {
  evmAddress: Address;
  evmPrivateKey: `0x${string}`;
  solanaAddress: string;
  solanaSecretKey: Uint8Array;
};

export function deriveAccountsFromMnemonic(mnemonic: string): DerivedAccounts {
  const normalized = mnemonic.trim().toLowerCase();
  if (!bip39.validateMnemonic(normalized)) {
    throw new Error("Invalid recovery phrase");
  }

  const evmAccount = mnemonicToAccount(normalized, { path: EVM_DERIVATION_PATH as `m/44'/60'/${string}` });
  // viem doesn't expose the raw private key from a mnemonic account, so derive it
  // ourselves via the same path against the BIP39 seed for signing outside viem's account object.
  const seed = bip39.mnemonicToSeedSync(normalized);
  const evmPrivateKey = derivePrivateKeyEvm(seed);

  const solanaSeed = derivePath(SOLANA_DERIVATION_PATH, seed.toString("hex")).key;
  const solanaKeypair = Keypair.fromSeed(solanaSeed);

  return {
    evmAddress: evmAccount.address,
    evmPrivateKey,
    solanaAddress: solanaKeypair.publicKey.toBase58(),
    solanaSecretKey: solanaKeypair.secretKey,
  };
}

// EVM (BIP32 secp256k1) derivation at m/44'/60'/0'/0/0, done with @scure primitives
// so we have the raw private key (viem's mnemonicToAccount keeps it internal).
function derivePrivateKeyEvm(seed: Buffer): `0x${string}` {
  const hdKey = HDKey.fromMasterSeed(seed);
  const child = hdKey.derive(EVM_DERIVATION_PATH);
  if (!child.privateKey) throw new Error("Failed to derive EVM private key");
  return `0x${Buffer.from(child.privateKey).toString("hex")}`;
}
