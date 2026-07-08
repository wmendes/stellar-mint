/**
 * Reproduce Class 3 — Liquidez & AMM Nativo.
 *
 *   npm run reproduce:class-3
 *
 * The asset leaves the account axis: it enters a native liquidity pool, where the price is a
 * constant-product formula (x·y=k), not any account's decision. Seeds a cBRL/USDx pool, shows the
 * first-deposit-sets-the-price gotcha (a price band off the current price is rejected), swaps
 * USDx → cBRL with a strict-send path payment, and withdraws.
 *
 * Hermetic: fresh issuer / liquidity-provider / swapper accounts (see _helpers.ts). cBRL is left
 * ungoverned here (no auth flags) so the pool isn't blocked by authorization — Class 3 is about the
 * market, not control.
 */
import { Asset } from "@stellar/stellar-sdk";
import { send } from "../../src/lib/tx.js";
import { makePool } from "../../src/lib/asset.js";
import { changeTrust } from "../../src/operations/trustline.js";
import { distribute } from "../../src/operations/issue.js";
import { trustPoolShare, deposit, withdraw } from "../../src/operations/amm.js";
import { strictSendSwap } from "../../src/operations/swap.js";
import {
  banner,
  freshAccount,
  balanceOf,
  poolInfo,
  poolShares,
  step,
  assert,
  assertFailsWith,
  success,
} from "./_helpers.js";

const amt = (n: number) => n.toFixed(7);

async function main() {
  banner("Class 3 — Liquidez & AMM Nativo");

  step("Create + fund issuer, liquidity provider (lp), swapper");
  const issuer = await freshAccount("issuer");
  const lp = await freshAccount("lp");
  const swapper = await freshAccount("swapper");
  const cBRL = new Asset("cBRL", issuer.publicKey());
  const USDx = new Asset("USDx", issuer.publicKey());
  const { pool, poolId } = makePool(cBRL, USDx);

  step("Fund holders: trustlines + grants (lp gets both assets; swapper gets USDx)");
  await send(lp, [changeTrust(cBRL), changeTrust(USDx)]);
  await send(swapper, [changeTrust(cBRL), changeTrust(USDx)]);
  await send(issuer, [
    distribute(cBRL, lp.publicKey(), amt(6000)),
    distribute(USDx, lp.publicKey(), amt(1200)),
    distribute(USDx, swapper.publicKey(), amt(100)),
  ]);
  assert((await balanceOf(lp.publicKey(), cBRL)) === amt(6000), "lp holds 6000 cBRL");

  step("Seed the pool: trust the pool share, then deposit 5000 cBRL : 1000 USDx (sets price 5:1)");
  await send(lp, [trustPoolShare(pool)]);
  await send(lp, [deposit(cBRL, USDx, poolId, { stablecoin: amt(5000), usd: amt(1000) })]);
  const seeded = await poolInfo(poolId);
  assert(
    seeded.reserves[`${cBRL.getCode()}:${cBRL.getIssuer()}`] === amt(5000) &&
      seeded.reserves[`${USDx.getCode()}:${USDx.getIssuer()}`] === amt(1000),
    "pool seeded with reserves 5000 cBRL / 1000 USDx",
  );
  assert(Number(await poolShares(lp.publicKey(), poolId)) > 0, "lp holds pool shares");

  step("THE GOTCHA: the first deposit set the price; a band off the current price is rejected");
  await assertFailsWith(
    "bad_price",
    "a deposit whose price band misses the current pool price is rejected",
    () =>
      send(lp, [
        deposit(
          cBRL,
          USDx,
          poolId,
          { stablecoin: amt(100), usd: amt(100) },
          { min: "0.9", max: "1.1" },
        ),
      ]),
  );

  step(
    "Swap: swapper sends 100 USDx → cBRL via a strict-send path payment (slippage floor destMin)",
  );
  const before = await poolInfo(poolId);
  await send(swapper, [
    strictSendSwap({
      sendAsset: USDx,
      sendAmount: amt(100),
      destination: swapper.publicKey(),
      destAsset: cBRL,
      destMin: amt(1),
      path: [],
    }),
  ]);
  assert(
    Number(await balanceOf(swapper.publicKey(), cBRL)) > 0,
    "swapper received cBRL from the pool",
  );
  const after = await poolInfo(poolId);
  const usdKey = `${USDx.getCode()}:${USDx.getIssuer()}`;
  assert(
    Number(after.reserves[usdKey]) > Number(before.reserves[usdKey]),
    "pool price moved: USDx reserve rose (swap pushed the constant-product curve)",
  );

  step("Withdraw: lp burns all shares and gets both reserves back");
  const shares = await poolShares(lp.publicKey(), poolId);
  const cBRLbefore = await balanceOf(lp.publicKey(), cBRL);
  await send(lp, [withdraw(poolId, shares, "0", "0")]);
  assert((await poolShares(lp.publicKey(), poolId)) === amt(0), "lp pool shares back to 0");
  assert(
    Number(await balanceOf(lp.publicKey(), cBRL)) > Number(cBRLbefore),
    "lp received cBRL back on withdrawal",
  );

  success(
    "Class 3 reproduced: seed a pool (first deposit sets the price), strict-send swap, and withdraw — price ceded to x·y=k.",
  );
}

main().catch((e) => {
  console.error("\n❌ reproduce:class-3 failed:", e.message ?? e);
  process.exit(1);
});
