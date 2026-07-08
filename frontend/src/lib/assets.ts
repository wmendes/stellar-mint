/** Asset builders for the frontend, from env config. Mirrors src/lib/asset.ts in the scripts. */
import { Asset, LiquidityPoolAsset, LiquidityPoolFeeV18, getLiquidityPoolId } from "@stellar/stellar-sdk";
import { CBRL_ISSUER, USDX_ISSUER } from "./network.js";

export const cBRL = new Asset("cBRL", CBRL_ISSUER);
export const USDx = new Asset("USDx", USDX_ISSUER);

/** cBRL/USDx pool-share asset (reserves in canonical order) + its id. */
export function pool(): { asset: LiquidityPoolAsset; id: string } {
  const [a, b] = Asset.compare(cBRL, USDx) <= 0 ? [cBRL, USDx] : [USDx, cBRL];
  const asset = new LiquidityPoolAsset(a, b, LiquidityPoolFeeV18);
  const id = getLiquidityPoolId("constant_product", asset.getLiquidityPoolParameters()).toString("hex");
  return { asset, id };
}
