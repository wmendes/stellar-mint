/**
 * bootstrap.ts — create + friendbot-fund the three account roles, then record artifacts.
 *
 * The analogue of the album's `bootstrap.sh`: it prepares the world so the class demos have real,
 * funded testnet accounts to work with. Idempotent — safe to re-run; it reuses an existing keystore.
 *
 *   npm run bootstrap
 */
import { assertTestnet, HORIZON_URL, NETWORK_PASSPHRASE } from "../src/lib/network.js";
import { ROLES, loadOrCreateKeystore } from "../src/lib/keys.js";
import { ensureFunded } from "../src/lib/friendbot.js";
import { resolveAssets } from "../src/lib/asset.js";
import { writeArtifacts } from "../src/lib/artifacts.js";

async function main() {
  assertTestnet();
  console.log(`→ Network: ${NETWORK_PASSPHRASE}`);
  console.log(`→ Horizon: ${HORIZON_URL}\n`);

  const keys = loadOrCreateKeystore();

  for (const role of ROLES) {
    const pk = keys[role].publicKey();
    process.stdout.write(`  funding ${role.padEnd(11)} ${pk} ... `);
    await ensureFunded(pk);
    console.log("ok");
  }

  const assets = resolveAssets(keys);
  const stablecoinId = `${assets.stablecoin.code}:${assets.stablecoin.issuer}`;
  const usdId = `${assets.usd.code}:${assets.usd.issuer}`;

  writeArtifacts(
    {
      network: "testnet",
      accounts: {
        issuer: keys.issuer.publicKey(),
        distributor: keys.distributor.publicKey(),
        user: keys.user.publicKey(),
      },
      assets: { stablecoin: stablecoinId, usd: usdId },
      poolId: assets.poolId,
    },
    "bootstrap: created + funded accounts",
  );

  console.log(`\n✅ Bootstrapped.`);
  console.log(`   stablecoin: ${stablecoinId}`);
  console.log(`   usd:        ${usdId}`);
  console.log(`   pool id:    ${assets.poolId}`);
  console.log(`\n   Keystore + asset.artifacts.json written. Next: npm run issue`);
}

main().catch((e) => {
  console.error("bootstrap failed:", e);
  process.exit(1);
});
