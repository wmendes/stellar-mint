/**
 * Shared helpers for the "reproduce this" acceptance scripts.
 *
 * Each reproduce script is HERMETIC: it creates its own fresh, friendbot-funded accounts every run,
 * independent of the shared keystore. This matters because Class 2 *irreversibly locks* its issuer —
 * a shared issuer would break every later re-run. Fresh accounts keep each check deterministic and
 * repeatable (decisions.md D9).
 */
import { Keypair } from "@stellar/stellar-sdk";
import type { Asset } from "@stellar/stellar-sdk";
import { assertTestnet } from "../../src/lib/network.js";
import { ensureFunded } from "../../src/lib/friendbot.js";
import { server } from "../../src/lib/horizon.js";
import { allResultCodes, friendlyError } from "../../src/lib/horizon.js";

/** Create a fresh random keypair and fund it via friendbot. */
export async function freshAccount(label: string): Promise<Keypair> {
  const kp = Keypair.random();
  await ensureFunded(kp.publicKey());
  console.log(`  · ${label.padEnd(12)} ${kp.publicKey()}`);
  return kp;
}

/** Read a holder's balance of `asset` (returns "0" if no trustline / no balance). */
export async function balanceOf(accountId: string, asset: Asset): Promise<string> {
  const acc = await server.loadAccount(accountId);
  const line = acc.balances.find(
    (b) =>
      "asset_code" in b &&
      "asset_issuer" in b &&
      b.asset_code === asset.getCode() &&
      b.asset_issuer === asset.getIssuer(),
  );
  return line ? line.balance : "0";
}

/** Read a pool's reserves (keyed by "code:issuer" / "native") and total shares. */
export async function poolInfo(
  poolId: string,
): Promise<{ reserves: Record<string, string>; totalShares: string }> {
  const p = await server.liquidityPools().liquidityPoolId(poolId).call();
  const reserves: Record<string, string> = {};
  for (const r of p.reserves) reserves[r.asset] = r.amount;
  return { reserves, totalShares: p.total_shares };
}

/** Read a holder's pool-share balance for `poolId` (returns "0" if none). */
export async function poolShares(accountId: string, poolId: string): Promise<string> {
  const acc = await server.loadAccount(accountId);
  const line = acc.balances.find(
    (b) =>
      b.asset_type === "liquidity_pool_shares" &&
      (b as { liquidity_pool_id?: string }).liquidity_pool_id === poolId,
  );
  return line ? line.balance : "0";
}

export function step(title: string): void {
  console.log(`\n▶ ${title}`);
}

export function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`ASSERT FAILED: ${msg}`);
  console.log(`  ✓ ${msg}`);
}

/**
 * Assert that `fn` fails with a Horizon operation result code matching `expectedCode`.
 * Returns normally on the expected failure; throws if it unexpectedly succeeds or fails differently.
 */
export async function assertFailsWith(
  expectedCode: string,
  msg: string,
  fn: () => Promise<unknown>,
) {
  try {
    await fn();
  } catch (e) {
    const codes = allResultCodes(e);
    if (codes.some((c) => c.includes(expectedCode))) {
      console.log(`  ✓ ${msg} (got ${codes.join(", ") || expectedCode})`);
      return;
    }
    throw new Error(
      `ASSERT FAILED: ${msg} — expected op code containing "${expectedCode}", got: ${friendlyError(e)}`,
    );
  }
  throw new Error(`ASSERT FAILED: ${msg} — expected failure "${expectedCode}" but it succeeded`);
}

export function banner(title: string): void {
  assertTestnet();
  console.log(`\n${"=".repeat(64)}\n  ${title}\n${"=".repeat(64)}`);
}

export function success(msg: string): void {
  console.log(`\n✅ ${msg}\n`);
}
