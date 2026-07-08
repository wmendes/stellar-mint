/**
 * asset.config.ts — the declarative description of what we issue (decisions.md D10).
 *
 * Change this file, re-run `npm run issue`, and the asset is (re)created with these properties.
 * The resolver enforces the load-bearing order: control flags are set on the issuer BEFORE any
 * distribution happens (D11) — because clawback is not retroactive.
 *
 * This is a fictional, testnet-only toy asset. `cBRL` is NOT a real financial product.
 */
import type { AssetConfig } from "./src/lib/config.js";

export const config: AssetConfig = {
  network: "testnet",

  // The community stablecoin issued by our "casa da moeda comunitária".
  stablecoin: {
    code: "cBRL",
    issuer: "issuer",
    distributor: "distributor",
    totalSupply: "1000000", // 1,000,000 cBRL minted issuer -> distributor
    userGrant: "500", // 500 cBRL distributor -> user
    flags: {
      authRequired: true, // holders must be authorized before receiving
      authRevocable: true, // issuer can freeze a trustline (and is a prerequisite for clawback)
      clawbackEnabled: true, // issuer can claw back balances (binds trustlines opened after this)
    },
    lockIssuer: false, // flip to true in the fixed-supply demo (irreversible!)
  },

  // A self-issued mock USD, so the Class 3 pool/swap demos are fully reproducible (D7).
  // In the real world this would be Circle's USDC (a different issuer entirely).
  usd: {
    code: "USDx",
    issuer: "issuer",
    userGrant: "1000", // 1000 USDx -> user (for liquidity + swaps)
  },

  // Native AMM pool: cBRL <-> USDx.
  pool: {
    fee: 30, // 0.30% — LiquidityPoolFeeV18, the only fee the protocol supports
    seed: { stablecoin: "5000", usd: "1000" }, // 5:1 => 1 USDx ≈ 5 cBRL
  },
};

export default config;
