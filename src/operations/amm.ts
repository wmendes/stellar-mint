/**
 * Liquidity pool operations (Class 3) — control ceded to code.
 *
 * A pool is off the account axis: no account decides its price. You hold a stake via a pool-share
 * trustline, mint it by depositing both reserves, and burn it by withdrawing. The price is a
 * constant-product formula `x·y = k`.
 *
 * Gotcha baked into the API: `liquidityPoolDeposit` amounts are ordered by the pool's CANONICAL
 * reserve order (assetA, assetB), which may differ from (cBRL, USDx). `deposit` maps your
 * asset-labeled amounts to the right slots so you never have to think about it.
 */
import { Operation, Asset } from "@stellar/stellar-sdk";
import type { LiquidityPoolAsset } from "@stellar/stellar-sdk";

/** Trust the pool-share asset — consent to hold a stake in the pool (costs a base reserve). */
export function trustPoolShare(pool: LiquidityPoolAsset) {
  return Operation.changeTrust({ asset: pool });
}

export interface DepositAmounts {
  stablecoin: string;
  usd: string;
}

export interface PriceBand {
  /** Lower bound on the pool price (reserveA/reserveB). */
  min: string;
  /** Upper bound on the pool price. */
  max: string;
}

/**
 * Deposit liquidity. `amounts` are labeled by asset; we place them into the canonical A/B slots.
 *
 * `band` bounds the acceptable pool price (reserveA/reserveB) and is the real gotcha: on the FIRST
 * deposit any band that contains your ratio works and *sets* the price; on a later deposit, a band
 * that doesn't straddle the current price makes the op fail. Default band is wide (first-deposit safe).
 */
export function deposit(
  stablecoinAsset: Asset,
  usdAsset: Asset,
  poolId: string,
  amounts: DepositAmounts,
  band: PriceBand = { min: "0.0000001", max: "10000000" },
) {
  const aIsStable = Asset.compare(stablecoinAsset, usdAsset) <= 0;
  const maxAmountA = aIsStable ? amounts.stablecoin : amounts.usd;
  const maxAmountB = aIsStable ? amounts.usd : amounts.stablecoin;
  return Operation.liquidityPoolDeposit({
    liquidityPoolId: poolId,
    maxAmountA,
    maxAmountB,
    minPrice: band.min,
    maxPrice: band.max,
  });
}

/** Withdraw `shares` of liquidity, requiring at least `minA`/`minB` of each reserve back. */
export function withdraw(poolId: string, shares: string, minA = "0", minB = "0") {
  return Operation.liquidityPoolWithdraw({
    liquidityPoolId: poolId,
    amount: shares,
    minAmountA: minA,
    minAmountB: minB,
  });
}
