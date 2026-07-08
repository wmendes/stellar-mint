/**
 * The shape of `asset.config.ts` — issuance described as versioned data (decisions.md D10).
 *
 * This is the classic-asset analogue of the album's `caatinga.config.ts`: instead of an imperative
 * bootstrap script, you *describe* the asset (code, account roles, supply, control flags, pool
 * params) and a small resolver (`scripts/issue.ts`) applies it in the correct order —
 * flags → trustlines → distribution → pool (D11: flags before distribution).
 */
import type { Role } from "./keys.js";

export interface IssuerFlags {
  /** AUTH_REQUIRED — trustlines must be explicitly authorized by the issuer before use. */
  authRequired: boolean;
  /** AUTH_REVOCABLE — the issuer can freeze (deauthorize) a trustline. Required for clawback. */
  authRevocable: boolean;
  /** AUTH_CLAWBACK_ENABLED — the issuer can claw back balances. Only binds trustlines opened AFTER it is set. */
  clawbackEnabled: boolean;
}

export interface AssetSpec {
  code: string;
  /** Which keystore role issues this asset. Its address is half the asset's identity (CODE:ISSUER). */
  issuer: Role;
}

export interface AssetConfig {
  network: "testnet";

  /** The community stablecoin, cBRL. */
  stablecoin: AssetSpec & {
    /** Which role holds the circulating supply. */
    distributor: Role;
    /** Total amount minted from issuer → distributor. */
    totalSupply: string;
    /** Amount distributed distributor → user in the demos. */
    userGrant: string;
    /** Class 2 control flags, applied BEFORE any distribution (D11). */
    flags: IssuerFlags;
    /** Class 2 fixed-supply demo: lock the issuer (masterWeight 0). Irreversible. */
    lockIssuer: boolean;
  };

  /** The self-issued mock USD asset used for the Class 3 pool (decisions.md D7). */
  usd: AssetSpec & {
    /** Amount of USDx granted to the user for swapping/liquidity. */
    userGrant: string;
  };

  /** Class 3 native liquidity pool parameters. */
  pool: {
    /** Pool fee in basis points. 30 = 0.30% = LiquidityPoolFeeV18 (the only value the protocol allows). */
    fee: number;
    /** Initial deposit that sets the price. A 5:1 cBRL:USDx ratio => 1 USDx ≈ 5 cBRL. */
    seed: { stablecoin: string; usd: string };
  };
}
