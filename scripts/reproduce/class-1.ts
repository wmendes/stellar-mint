/**
 * Reproduce Class 1 — Emissão & Trustlines.
 *
 *   npm run reproduce:class-1
 *
 * Proves: an asset is a promise from an issuer; a trustline is the holder's consent. And the #1
 * beginner failure — paying before the trustline exists fails the whole transaction (`op_no_trust`).
 *
 * Hermetic: creates its own fresh issuer / distributor / holder accounts (see _helpers.ts).
 */
import { Asset } from "@stellar/stellar-sdk";
import { send } from "../../src/lib/tx.js";
import { changeTrust } from "../../src/operations/trustline.js";
import { distribute } from "../../src/operations/issue.js";
import {
  banner,
  freshAccount,
  balanceOf,
  step,
  assert,
  assertFailsWith,
  success,
} from "./_helpers.js";

const TOTAL_SUPPLY = "1000000";
const USER_GRANT = "500";

async function main() {
  banner("Class 1 — Emissão & Trustlines");

  step("Create + fund issuer, distributor, holder");
  const issuer = await freshAccount("issuer");
  const distributor = await freshAccount("distributor");
  const holder = await freshAccount("holder");

  // Identity is CODE:ISSUER — this issuer's key IS half the asset.
  const cBRL = new Asset("cBRL", issuer.publicKey());

  step("Issue the supply: distributor trusts cBRL, issuer pays it");
  await send(distributor, [changeTrust(cBRL)]);
  await send(issuer, [distribute(cBRL, distributor.publicKey(), TOTAL_SUPPLY)]);
  assert(
    (await balanceOf(distributor.publicKey(), cBRL)) === Number(TOTAL_SUPPLY).toFixed(7),
    `distributor holds ${TOTAL_SUPPLY} cBRL`,
  );

  step("THE BUG: pay a holder that has no trustline yet → op_no_trust");
  await assertFailsWith(
    "op_no_trust",
    "payment to a no-trustline account is rejected (whole tx fails)",
    () => send(distributor, [distribute(cBRL, holder.publicKey(), USER_GRANT)]),
  );

  step("The fix: holder consents with a trustline, THEN receives the grant");
  await send(holder, [changeTrust(cBRL)]);
  await send(distributor, [distribute(cBRL, holder.publicKey(), USER_GRANT)]);
  assert(
    (await balanceOf(holder.publicKey(), cBRL)) === Number(USER_GRANT).toFixed(7),
    `holder holds ${USER_GRANT} cBRL after trusting`,
  );

  success(
    "Class 1 reproduced: issue → consent (trustline) → distribute; and op_no_trust when consent is missing.",
  );
}

main().catch((e) => {
  console.error("\n❌ reproduce:class-1 failed:", e.message ?? e);
  process.exit(1);
});
