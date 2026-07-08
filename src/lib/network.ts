/**
 * Network configuration, read once from the environment.
 *
 * Everything targets Stellar **testnet** by default (decisions.md D2). Classic assets,
 * trustlines, liquidity pools, and path-finding are all first-class in Horizon, so Horizon
 * is our primary API (D4).
 */
import "dotenv/config";
import { Networks } from "@stellar/stellar-sdk";

export const HORIZON_URL = process.env.HORIZON_URL ?? "https://horizon-testnet.stellar.org";

export const NETWORK_PASSPHRASE = process.env.NETWORK_PASSPHRASE ?? Networks.TESTNET;

export const FRIENDBOT_URL = process.env.FRIENDBOT_URL ?? "https://friendbot.stellar.org";

export const KEYSTORE_PATH = process.env.KEYSTORE_PATH ?? "./.keystore.json";

/** A hard guard: this teaching repo is testnet-only. Refuse to run against the public network. */
export function assertTestnet(): void {
  if (NETWORK_PASSPHRASE === Networks.PUBLIC) {
    throw new Error(
      "stellar-mint is a testnet teaching repo. Refusing to run against the PUBLIC network. " +
        "This repo performs destructive, irreversible ops (freeze, clawback, lock-the-issuer).",
    );
  }
}
