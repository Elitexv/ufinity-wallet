import { Core } from "@walletconnect/core";
import { WalletKit } from "@reown/walletkit";

// The package re-exports WalletKit as a `const` (typeof the class), so it
// isn't directly usable as an instance type — derive it from init()'s return.
export type WalletKitInstance = Awaited<ReturnType<typeof WalletKit.init>>;

let walletKitPromise: Promise<WalletKitInstance> | null = null;

// Free at https://cloud.reown.com — required for the WalletConnect relay.
const PROJECT_ID = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;

export function getWalletKit(): Promise<WalletKitInstance> {
  if (!PROJECT_ID) {
    return Promise.reject(
      new Error("NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID is not set. Get a free project ID at https://cloud.reown.com")
    );
  }
  if (!walletKitPromise) {
    const core = new Core({ projectId: PROJECT_ID });
    walletKitPromise = WalletKit.init({
      core,
      metadata: {
        name: "Ufinity Wallet",
        description: "Self-custody multi-chain wallet with built-in swaps",
        url: typeof window !== "undefined" ? window.location.origin : "https://localhost",
        icons: [],
      },
    });
  }
  return walletKitPromise;
}
