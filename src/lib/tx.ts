/**
 * TransactionBuilder wrapper.
 *
 * `operations/*` builders return *unsigned* operations; signing is injected here. In the
 * scripts, we sign with a keystore `Keypair`; in the frontend, the same operations would be
 * signed by a wallet. Keeping the build/sign/submit shape in one place is the classic analogue
 * of the album's generated-client `signAndSend`.
 */
import { TransactionBuilder, BASE_FEE, Operation } from "@stellar/stellar-sdk";
import type { Keypair, xdr } from "@stellar/stellar-sdk";
import { server, submit } from "./horizon.js";
import { NETWORK_PASSPHRASE } from "./network.js";

/**
 * Build a transaction from a source account + operations, sign it with `source`
 * (plus any `extraSigners`), and submit it. Returns the Horizon success response.
 *
 * The source account is loaded fresh so the sequence number is always current.
 */
export async function send(
  source: Keypair,
  ops: xdr.Operation[],
  extraSigners: Keypair[] = [],
) {
  const account = await server.loadAccount(source.publicKey());
  const builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  });
  for (const op of ops) builder.addOperation(op);
  const tx = builder.setTimeout(180).build();
  tx.sign(source, ...extraSigners);
  return submit(tx);
}

/** Convenience: build + send a single operation. */
export function sendOne(source: Keypair, op: xdr.Operation, extraSigners: Keypair[] = []) {
  return send(source, [op], extraSigners);
}

// Re-export the operation namespace so builders and scripts share one import site.
export { Operation };
