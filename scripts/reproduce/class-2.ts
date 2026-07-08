/**
 * Reproduce Class 2 — Controle de Ativos & Stablecoins (the star class).
 *
 *   npm run reproduce:class-2
 *
 * Walks the RIGHT side of the control spectrum:
 *   - flags FIRST (AUTH_REQUIRED / AUTH_REVOCABLE / AUTH_CLAWBACK_ENABLED)
 *   - authorize → distribute → freeze/thaw → clawback
 *   - THE BUG: enabling clawback *after* distribution can't claw back existing tokens (not retroactive)
 *   - the irreversible lock: masterWeight 0 → no further issuance
 *
 * Hermetic: every issuer here is a fresh, throwaway account (see _helpers.ts) — one of them gets
 * permanently locked, which is exactly why we never touch the shared keystore.
 */
import { Asset } from "@stellar/stellar-sdk";
import { send } from "../../src/lib/tx.js";
import { changeTrust } from "../../src/operations/trustline.js";
import { distribute } from "../../src/operations/issue.js";
import {
  setIssuerFlags,
  authorizeTrustline,
  freezeTrustline,
  thawTrustline,
  lockIssuer,
} from "../../src/operations/flags.js";
import { clawback } from "../../src/operations/clawback.js";
import {
  banner,
  freshAccount,
  balanceOf,
  step,
  assert,
  assertFailsWith,
  success,
} from "./_helpers.js";

const amt = (n: number) => n.toFixed(7);

async function main() {
  banner("Class 2 — Controle de Ativos & Stablecoins");

  step("Create + fund issuer, distributor, user");
  const issuer = await freshAccount("issuer");
  const distributor = await freshAccount("distributor");
  const user = await freshAccount("user");
  const cBRL = new Asset("cBRL", issuer.publicKey());

  step("1. Flags FIRST (D11): AUTH_REQUIRED | AUTH_REVOCABLE | AUTH_CLAWBACK_ENABLED");
  await send(issuer, [
    setIssuerFlags({ authRequired: true, authRevocable: true, clawbackEnabled: true }),
  ]);

  step("2. AUTH_REQUIRED: paying an unauthorized trustline is rejected");
  await send(distributor, [changeTrust(cBRL)]);
  await assertFailsWith("not_authorized", "payment to an unauthorized trustline is rejected", () =>
    send(issuer, [distribute(cBRL, distributor.publicKey(), amt(1000))]),
  );

  step("3. Authorize the trustlines, then distribute");
  await send(issuer, [authorizeTrustline(distributor.publicKey(), cBRL)]);
  await send(issuer, [distribute(cBRL, distributor.publicKey(), amt(100000))]);
  await send(user, [changeTrust(cBRL)]);
  await send(issuer, [authorizeTrustline(user.publicKey(), cBRL)]);
  await send(distributor, [distribute(cBRL, user.publicKey(), amt(500))]);
  assert(
    (await balanceOf(user.publicKey(), cBRL)) === amt(500),
    "user holds 500 cBRL after authorization",
  );

  step("4. FREEZE the user: their outbound payment fails; thaw restores it");
  await send(issuer, [freezeTrustline(user.publicKey(), cBRL)]);
  await assertFailsWith("not_authorized", "a frozen holder cannot send the asset", () =>
    send(user, [distribute(cBRL, distributor.publicKey(), amt(10))]),
  );
  await send(issuer, [thawTrustline(user.publicKey(), cBRL)]);
  await send(user, [distribute(cBRL, distributor.publicKey(), amt(10))]);
  assert(
    (await balanceOf(user.publicKey(), cBRL)) === amt(490),
    "thawed holder can send again (balance 490)",
  );

  step("5. CLAWBACK 100 cBRL from the user (supply falls)");
  await send(issuer, [clawback(cBRL, user.publicKey(), amt(100))]);
  assert(
    (await balanceOf(user.publicKey(), cBRL)) === amt(390),
    "clawed back 100 cBRL (balance 390)",
  );

  step("THE BUG: clawback is NOT retroactive — enable it AFTER distribution and it can't seize");
  const lateIssuer = await freshAccount("lateIssuer");
  const lateHolder = await freshAccount("lateHolder");
  const LATE = new Asset("cBRL", lateIssuer.publicKey()); // same code, different issuer = different asset
  await send(lateHolder, [changeTrust(LATE)]);
  await send(lateIssuer, [distribute(LATE, lateHolder.publicKey(), amt(1000))]); // distribute FIRST
  await send(lateIssuer, [
    setIssuerFlags({ authRequired: false, authRevocable: true, clawbackEnabled: true }),
  ]); // flag too late
  await assertFailsWith(
    "clawback",
    "clawback of a trustline opened BEFORE the flag is rejected (authority encoded too late)",
    () => send(lateIssuer, [clawback(LATE, lateHolder.publicKey(), amt(100))]),
  );

  step("6. LOCK the issuer (masterWeight 0): irreversible fixed supply");
  await send(issuer, [lockIssuer()]);
  await assertFailsWith(
    "bad_auth",
    "a locked issuer can no longer issue (supply is now fixed, forever)",
    () => send(issuer, [distribute(cBRL, distributor.publicKey(), amt(1))]),
  );

  success(
    "Class 2 reproduced: authorize/freeze/clawback, the non-retroactive-clawback bug, and the irreversible lock.",
  );
}

main().catch((e) => {
  console.error("\n❌ reproduce:class-2 failed:", e.message ?? e);
  process.exit(1);
});
