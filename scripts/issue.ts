/**
 * issue.ts — apply asset.config.ts to issue + govern + distribute the stablecoin.
 *
 * The ordering is the lesson (decisions.md D11): control flags are set on the issuer BEFORE any
 * distribution, because clawback is not retroactive. The optional lock step is last and irreversible.
 *
 *   npm run issue
 */
import { assertTestnet } from "../src/lib/network.js";
import { loadKeystore } from "../src/lib/keys.js";
import { resolveAssets } from "../src/lib/asset.js";
import { send } from "../src/lib/tx.js";
import { writeArtifacts } from "../src/lib/artifacts.js";
import config from "../asset.config.js";
import { changeTrust } from "../src/operations/trustline.js";
import { distribute } from "../src/operations/issue.js";
import { setIssuerFlags, authorizeTrustline, lockIssuer } from "../src/operations/flags.js";

async function main() {
  assertTestnet();
  const keys = loadKeystore();
  const assets = resolveAssets(keys);
  const { stablecoin } = assets;
  const { flags, totalSupply, userGrant, lockIssuer: doLock } = config.stablecoin;

  console.log(`Issuing ${stablecoin.getCode()}:${stablecoin.getIssuer()}\n`);

  // 1. FLAGS FIRST (D11) — authority must be encoded before any token exists.
  console.log(
    `  1. issuer flags: authRequired=${flags.authRequired} authRevocable=${flags.authRevocable} clawback=${flags.clawbackEnabled}`,
  );
  await send(keys.issuer, [setIssuerFlags(flags)]);

  // 2. Trustlines — consent must exist before receiving.
  console.log("  2. distributor + user changeTrust(cBRL)");
  await send(keys.distributor, [changeTrust(stablecoin)]);
  await send(keys.user, [changeTrust(stablecoin)]);

  // 3. Authorize trustlines (required under AUTH_REQUIRED).
  if (flags.authRequired) {
    console.log("  3. issuer authorizes both trustlines");
    await send(keys.issuer, [
      authorizeTrustline(keys.distributor.publicKey(), stablecoin),
      authorizeTrustline(keys.user.publicKey(), stablecoin),
    ]);
  }

  // 4. Distribute — now, and only now, does supply come into existence.
  console.log(
    `  4. distribute: issuer → distributor (${totalSupply}); distributor → user (${userGrant})`,
  );
  await send(keys.issuer, [distribute(stablecoin, keys.distributor.publicKey(), totalSupply)]);
  await send(keys.distributor, [distribute(stablecoin, keys.user.publicKey(), userGrant)]);

  // 5. Optional, irreversible: lock the issuer for a credibly fixed supply.
  if (doLock) {
    console.log("  5. LOCK issuer (masterWeight: 0) — IRREVERSIBLE");
    await send(keys.issuer, [lockIssuer()]);
  }

  writeArtifacts(
    {
      network: "testnet",
      accounts: {
        issuer: keys.issuer.publicKey(),
        distributor: keys.distributor.publicKey(),
        user: keys.user.publicKey(),
      },
      assets: {
        stablecoin: `${stablecoin.getCode()}:${stablecoin.getIssuer()}`,
        usd: `${assets.usd.getCode()}:${assets.usd.getIssuer()}`,
      },
      poolId: assets.poolId,
    },
    `issue: flags→trustlines→distribute (${totalSupply} cBRL)${doLock ? " + locked issuer" : ""}`,
  );

  console.log(
    `\n✅ Issued ${stablecoin.getCode()} with control flags applied before distribution.`,
  );
  if (doLock)
    console.log("   Issuer is LOCKED — supply is now fixed and no further issuance is possible.");
}

main().catch((e) => {
  console.error("issue failed:", e);
  process.exit(1);
});
