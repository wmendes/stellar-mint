/**
 * Trustline operations (Class 1).
 *
 * A trustline is the *holder's* consent to hold an asset — the leftmost point on the control
 * spectrum. It is an operation on the HOLDER's own account, not the issuer's: control begins as
 * consent. Without a trustline, a payment of the asset fails with `op_no_trust`.
 */
import { Operation } from "@stellar/stellar-sdk";
import type { Asset } from "@stellar/stellar-sdk";
import { server } from "../lib/horizon.js";

/** Add or update a trustline for `asset` with an optional holding limit (default: max). */
export function changeTrust(asset: Asset, limit?: string) {
  return Operation.changeTrust(limit === undefined ? { asset } : { asset, limit });
}

/** Remove a trustline by setting its limit to 0 (only works when the balance is 0). */
export function removeTrustline(asset: Asset) {
  return Operation.changeTrust({ asset, limit: "0" });
}

export interface TrustlineState {
  balance: string;
  limit: string;
  /** Whether the issuer has authorized this trustline (relevant under AUTH_REQUIRED). */
  authorized: boolean;
}

/** Read a holder's trustline for `asset` from Horizon, or null if none exists. */
export async function checkTrustline(
  accountId: string,
  asset: Asset,
): Promise<TrustlineState | null> {
  const account = await server.loadAccount(accountId);
  const line = account.balances.find(
    (b) =>
      "asset_code" in b &&
      "asset_issuer" in b &&
      b.asset_code === asset.getCode() &&
      b.asset_issuer === asset.getIssuer(),
  );
  if (!line || !("limit" in line)) return null;
  return {
    balance: line.balance,
    limit: line.limit,
    authorized: "is_authorized" in line ? Boolean(line.is_authorized) : true,
  };
}
