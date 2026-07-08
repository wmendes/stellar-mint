/**
 * Issuance / distribution operations (Class 1).
 *
 * On classic Stellar there is no "mint" function: issuing is simply a PAYMENT from the issuer
 * account. Total supply is the sum of all balances not held by the issuer. So `distribute` is the
 * one primitive that both creates supply (issuer → distributor) and moves it (distributor → user).
 */
import { Operation } from "@stellar/stellar-sdk";
import type { Asset } from "@stellar/stellar-sdk";

/** A payment of `amount` of `asset` to `destination`. Sourced from the issuer, this *creates* supply. */
export function distribute(asset: Asset, destination: string, amount: string) {
  return Operation.payment({ destination, asset, amount });
}
