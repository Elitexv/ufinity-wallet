import { toHex, isHex, type Hex } from "viem";
import type { DerivedAccounts } from "@/lib/wallet/hd";
import { getEvmAccount, getEvmWalletClient } from "@/lib/wallet/signers";
import { EVM_CHAIN_LIST, type EvmChainId } from "@/lib/chains/evm";

export const SUPPORTED_EIP155_METHODS = [
  "personal_sign",
  "eth_sign",
  "eth_signTypedData",
  "eth_signTypedData_v3",
  "eth_signTypedData_v4",
  "eth_sendTransaction",
  "wallet_switchEthereumChain",
];

export const SUPPORTED_EIP155_EVENTS = ["chainChanged", "accountsChanged"];

export function parseEip155ChainId(caip2ChainId: string): EvmChainId | null {
  const numeric = Number(caip2ChainId.replace("eip155:", ""));
  return EVM_CHAIN_LIST.some((c) => c.id === numeric) ? (numeric as EvmChainId) : null;
}

function toMessageHex(input: string): Hex {
  return isHex(input) ? input : toHex(input);
}

// Executes a WalletConnect session_request against our derived EVM account.
// Throws on unsupported methods or unsupported chains — the caller turns
// that into a JSON-RPC error response.
export async function handleEip155Request(
  accounts: DerivedAccounts,
  chainId: EvmChainId,
  method: string,
  params: unknown[]
): Promise<unknown> {
  const account = getEvmAccount(accounts);

  switch (method) {
    case "personal_sign": {
      const [message] = params as [string, string];
      return account.signMessage({ message: { raw: toMessageHex(message) } });
    }
    case "eth_sign": {
      // Legacy method: params are [address, message] (reversed vs personal_sign).
      const [, message] = params as [string, string];
      return account.signMessage({ message: { raw: toMessageHex(message) } });
    }
    case "eth_signTypedData":
    case "eth_signTypedData_v3":
    case "eth_signTypedData_v4": {
      const [, typedDataJson] = params as [string, string];
      const parsed = JSON.parse(typedDataJson);
      const { EIP712Domain, ...types } = parsed.types ?? {};
      void EIP712Domain;
      return account.signTypedData({
        domain: parsed.domain,
        types,
        primaryType: parsed.primaryType,
        message: parsed.message,
      });
    }
    case "eth_sendTransaction": {
      const [tx] = params as [{ to?: string; data?: string; value?: string; gas?: string }];
      const walletClient = getEvmWalletClient(accounts, chainId);
      return walletClient.sendTransaction({
        to: tx.to as `0x${string}` | undefined,
        data: tx.data as `0x${string}` | undefined,
        value: tx.value ? BigInt(tx.value) : undefined,
        gas: tx.gas ? BigInt(tx.gas) : undefined,
      });
    }
    case "wallet_switchEthereumChain": {
      const [{ chainId: hexChainId }] = params as [{ chainId: string }];
      const requested = parseInt(hexChainId, 16);
      if (!EVM_CHAIN_LIST.some((c) => c.id === requested)) {
        throw new Error(`Chain ${hexChainId} is not supported by this wallet`);
      }
      return null;
    }
    default:
      throw new Error(`Method ${method} is not supported`);
  }
}
