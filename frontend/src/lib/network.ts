/** Network + asset config, read from VITE_* env (populated from asset.artifacts.json). */
import { Networks } from "@stellar/stellar-sdk";

export const HORIZON_URL = import.meta.env.VITE_HORIZON_URL ?? "https://horizon-testnet.stellar.org";
export const NETWORK_PASSPHRASE = import.meta.env.VITE_NETWORK_PASSPHRASE ?? Networks.TESTNET;
export const FRIENDBOT_URL = import.meta.env.VITE_FRIENDBOT_URL ?? "https://friendbot.stellar.org";

export const CBRL_ISSUER = import.meta.env.VITE_CBRL_ISSUER ?? "";
export const USDX_ISSUER = import.meta.env.VITE_USDX_ISSUER ?? "";
export const POOL_ID = import.meta.env.VITE_POOL_ID ?? "";

export const isConfigured = Boolean(CBRL_ISSUER && USDX_ISSUER);

/**
 * A hard guard, mirroring the backend's `assertTestnet` (src/lib/network.ts): this dApp is
 * testnet-only. It signs and submits destructive, irreversible ops (freeze, clawback, lock),
 * so it must never operate against the public network. Returns an error message when the
 * configured passphrase is PUBLIC so the caller can fail visibly instead of silently signing.
 */
export function testnetGuardError(): string | null {
  if (NETWORK_PASSPHRASE === Networks.PUBLIC) {
    return (
      "Stellar Mint is a testnet teaching dApp. It refuses to run against the PUBLIC network. " +
      "Set VITE_NETWORK_PASSPHRASE to the testnet passphrase."
    );
  }
  return null;
}
