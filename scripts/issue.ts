/**
 * issue.ts — apply asset.config.ts to issue + distribute the stablecoin (the shared demo asset).
 *
 * Class 1 form: trustlines + distribution of cBRL, using the shared keystore. (Class 2 extends this
 * to set issuer control flags BEFORE distribution and to optionally lock the issuer — see D11.)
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

async function main() {
  assertTestnet();
  const keys = loadKeystore();
  const assets = resolveAssets(keys);
  const { stablecoin } = assets;
  const { totalSupply, userGrant } = config.stablecoin;

  console.log(`Issuing ${stablecoin.getCode()}:${stablecoin.getIssuer()}\n`);

  // 1. Distributor consents to hold cBRL.
  console.log("  distributor changeTrust(cBRL) ...");
  await send(keys.distributor, [changeTrust(stablecoin)]);

  // 2. Issue the supply: issuer pays the distributor (this CREATES supply).
  console.log(`  issuer → distributor: ${totalSupply} cBRL ...`);
  await send(keys.issuer, [distribute(stablecoin, keys.distributor.publicKey(), totalSupply)]);

  // 3. User consents, then receives a grant from the distributor.
  console.log("  user changeTrust(cBRL) ...");
  await send(keys.user, [changeTrust(stablecoin)]);
  console.log(`  distributor → user: ${userGrant} cBRL ...`);
  await send(keys.distributor, [distribute(stablecoin, keys.user.publicKey(), userGrant)]);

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
    `issue: distributed ${totalSupply} cBRL (Class 1: ungoverned; flags applied from Class 2)`,
  );

  console.log(`\n✅ Issued + distributed cBRL. (No control flags yet — that's Class 2.)`);
}

main().catch((e) => {
  console.error("issue failed:", e);
  process.exit(1);
});
