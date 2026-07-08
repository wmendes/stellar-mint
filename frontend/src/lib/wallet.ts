/**
 * Wallet connection via Stellar Wallets Kit (multi-wallet). Reused ~verbatim from the album:
 * only the wallet id is persisted to localStorage; keys never leave the wallet.
 */
import {
  StellarWalletsKit,
  WalletNetwork,
  FREIGHTER_ID,
  allowAllModules,
} from "@creit.tech/stellar-wallets-kit";
import { NETWORK_PASSPHRASE } from "./network.js";

const STORAGE_KEY = "stellar-mint:wallet-id";

const kit = new StellarWalletsKit({
  network: NETWORK_PASSPHRASE as WalletNetwork,
  selectedWalletId: localStorage.getItem(STORAGE_KEY) ?? FREIGHTER_ID,
  modules: allowAllModules(),
});

let restoring: Promise<string | null> | null = null;

/** Open the wallet-selection modal and resolve the chosen address. */
export async function connect(): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    kit
      .openModal({
        onWalletSelected: async (option) => {
          try {
            kit.setWallet(option.id);
            localStorage.setItem(STORAGE_KEY, option.id);
            const { address } = await kit.getAddress();
            resolve(address);
          } catch (e) {
            reject(e);
          }
        },
        onClosed: () => reject(new Error("wallet selection cancelled")),
      })
      .catch(reject);
  });
}

/** Silently re-establish a session from the saved wallet id (deduped for StrictMode). */
export function restore(): Promise<string | null> {
  if (!localStorage.getItem(STORAGE_KEY)) return Promise.resolve(null);
  if (!restoring) {
    restoring = kit
      .getAddress()
      .then((r) => r.address)
      .catch(() => null)
      .finally(() => {
        restoring = null;
      });
  }
  return restoring;
}

export function disconnect(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/** Sign an XDR with the connected wallet; returns the signed XDR. */
export async function signTransaction(xdr: string): Promise<string> {
  const { signedTxXdr } = await kit.signTransaction(xdr, { networkPassphrase: NETWORK_PASSPHRASE });
  return signedTxXdr;
}
