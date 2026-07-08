/**
 * Asset builders.
 *
 * A classic asset's identity is the pair (code, issuer) — two "USDx" from different issuers are
 * *different assets*. So assets are always resolved against the keystore (which holds the issuer
 * account), never hard-coded.
 *
 * The liquidity pool (Class 3) has a subtle protocol rule: the two reserve assets must be in
 * **canonical (sorted) order**, or `new LiquidityPoolAsset(...)` throws. We sort with
 * `Asset.compare` so callers never have to think about it.
 */
import {
  Asset,
  LiquidityPoolAsset,
  LiquidityPoolFeeV18,
  getLiquidityPoolId,
} from "@stellar/stellar-sdk";
import type { Keypair } from "@stellar/stellar-sdk";
import type { Role } from "./keys.js";
import config from "../../asset.config.js";

export interface ResolvedAssets {
  /** cBRL — the community stablecoin. */
  stablecoin: Asset;
  /** USDx — the self-issued mock USD. */
  usd: Asset;
  /** The cBRL/USDx pool-share asset (reserves in canonical order). */
  pool: LiquidityPoolAsset;
  /** The hex pool id Horizon indexes the pool under. */
  poolId: string;
}

/** Resolve the course's assets (cBRL, USDx, and their pool) from a loaded keystore. */
export function resolveAssets(keys: Record<Role, Keypair>): ResolvedAssets {
  const stablecoin = new Asset(config.stablecoin.code, keys[config.stablecoin.issuer].publicKey());
  const usd = new Asset(config.usd.code, keys[config.usd.issuer].publicKey());

  // Canonical ordering is mandatory for a LiquidityPoolAsset (a real first-timer gotcha).
  const [assetA, assetB] =
    Asset.compare(stablecoin, usd) <= 0 ? [stablecoin, usd] : [usd, stablecoin];
  const pool = new LiquidityPoolAsset(assetA, assetB, LiquidityPoolFeeV18);
  const poolId = getLiquidityPoolId("constant_product", pool.getLiquidityPoolParameters()).toString(
    "hex",
  );

  return { stablecoin, usd, pool, poolId };
}
