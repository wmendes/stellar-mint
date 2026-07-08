/**
 * The Horizon client + the single submission indirection.
 *
 * Every transaction goes through `submit(tx)` so the *submitter* can be swapped later
 * (fee-bump, a relay, or a different network) without touching any operation or script
 * (decisions.md D8). This is the classic-asset analogue of the album's `submit()` seam.
 */
import { Horizon } from "@stellar/stellar-sdk";
import type { Transaction, FeeBumpTransaction } from "@stellar/stellar-sdk";
import { HORIZON_URL } from "./network.js";

export const server = new Horizon.Server(HORIZON_URL);

/** Submit a signed transaction, retrying once on a transient (5xx / timeout / rate-limit) error. */
export async function submit(
  tx: Transaction | FeeBumpTransaction,
): Promise<Horizon.HorizonApi.SubmitTransactionResponse> {
  try {
    return await server.submitTransaction(tx);
  } catch (e) {
    if (isTransient(e)) {
      return await server.submitTransaction(tx);
    }
    throw e;
  }
}

function isTransient(e: unknown): boolean {
  const status = (e as { response?: { status?: number } })?.response?.status;
  return status === 429 || status === 504 || (status !== undefined && status >= 500);
}

/**
 * Turn a raw Horizon/SDK error into a human-readable string, digging out the
 * transaction/operation `result_codes` that actually explain the failure
 * (e.g. `op_no_trust`, `op_low_reserve`, `tx_bad_auth`). Never returns `[object Object]`.
 */
export function friendlyError(e: unknown): string {
  const extras = (e as { response?: { data?: { extras?: HorizonExtras } } })?.response?.data
    ?.extras;
  if (extras?.result_codes) {
    const { transaction, operations } = extras.result_codes;
    const parts: string[] = [];
    if (transaction) parts.push(`tx=${transaction}`);
    if (operations?.length) parts.push(`ops=[${operations.join(", ")}]`);
    if (parts.length) return parts.join(" ");
  }
  if (e instanceof Error) return e.message;
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}

/** Extract the operation result codes (e.g. `["op_no_trust"]`) if present, for assertions. */
export function opResultCodes(e: unknown): string[] {
  const extras = (e as { response?: { data?: { extras?: HorizonExtras } } })?.response?.data
    ?.extras;
  return extras?.result_codes?.operations ?? [];
}

/**
 * All result codes from a Horizon error — operation codes AND the transaction code (e.g.
 * `tx_bad_auth` when a locked issuer signs). Used by assertions that don't care which level failed.
 */
export function allResultCodes(e: unknown): string[] {
  const extras = (e as { response?: { data?: { extras?: HorizonExtras } } })?.response?.data
    ?.extras;
  const codes = [...(extras?.result_codes?.operations ?? [])];
  if (extras?.result_codes?.transaction) codes.push(extras.result_codes.transaction);
  return codes;
}

interface HorizonExtras {
  result_codes?: {
    transaction?: string;
    operations?: string[];
  };
}
