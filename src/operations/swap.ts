/**
 * Swaps via path payments (Class 3).
 *
 * A path payment converts one asset to another along a path of pools/order books. `strictSend` fixes
 * the amount sent and guarantees a MINIMUM received (`destMin`) — that minimum is your slippage
 * protection: if the pool can't deliver at least that much, the whole op fails rather than filling at
 * a bad price. For a direct cBRL/USDx pool the `path` is empty (the pool is the direct route).
 */
import { Operation, Asset } from "@stellar/stellar-sdk";
import { server } from "../lib/horizon.js";

export interface StrictSendArgs {
  sendAsset: Asset;
  sendAmount: string;
  destination: string;
  destAsset: Asset;
  /** Slippage floor: fail unless at least this much destAsset is received. */
  destMin: string;
  /** Intermediate hops (empty for a direct pair). */
  path?: Asset[];
}

/** Build a strict-send path payment (a swap with a slippage floor). */
export function strictSendSwap(args: StrictSendArgs) {
  return Operation.pathPaymentStrictSend({
    sendAsset: args.sendAsset,
    sendAmount: args.sendAmount,
    destination: args.destination,
    destAsset: args.destAsset,
    destMin: args.destMin,
    path: args.path ?? [],
  });
}

/**
 * Ask Horizon for the best path to convert `sendAmount` of `sendAsset` into `destAsset`.
 * Returns the intermediate hops (may be empty for a direct pair) and the quoted destination amount.
 */
export async function findPath(
  sendAsset: Asset,
  sendAmount: string,
  destAsset: Asset,
): Promise<{ path: Asset[]; destinationAmount: string } | null> {
  const res = await server.strictSendPaths(sendAsset, sendAmount, [destAsset]).call();
  const record = res.records[0];
  if (!record) return null;
  const path = record.path.map((a) =>
    a.asset_type === "native"
      ? Asset.native()
      : new Asset(a.asset_code as string, a.asset_issuer as string),
  );
  return { path, destinationAmount: record.destination_amount };
}
