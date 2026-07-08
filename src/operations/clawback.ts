/**
 * Clawback (Class 2) — the maximum of issuer authority.
 *
 * The issuer removes a balance directly from a holder and destroys it. Requires
 * AUTH_CLAWBACK_ENABLED, and — the sharp lesson — binds ONLY trustlines opened *after* that flag was
 * set. Clawback is not retroactive. Issuer-sourced.
 */
import { Operation } from "@stellar/stellar-sdk";
import type { Asset } from "@stellar/stellar-sdk";

/** Claw back `amount` of `asset` from holder `from`, destroying it (reducing supply). */
export function clawback(asset: Asset, from: string, amount: string) {
  return Operation.clawback({ asset, from, amount });
}

/** Claw back a pending claimable balance by its id (e.g. one created for a frozen holder). */
export function clawbackClaimableBalance(balanceId: string) {
  return Operation.clawbackClaimableBalance({ balanceId });
}
