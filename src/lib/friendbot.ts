/**
 * Testnet account funding via friendbot (decisions.md D2/D8).
 *
 * New testnet accounts need a starting XLM balance before they can do anything (create
 * trustlines, hold assets, pay fees). Friendbot creates + funds an account for free.
 */
import { FRIENDBOT_URL } from "./network.js";

/**
 * Ensure `address` exists and is funded. Treats "account already exists" as success, so it is
 * safe to call repeatedly (idempotent) — the album's `ensureFunded` pattern.
 */
export async function ensureFunded(address: string): Promise<void> {
  const res = await fetch(`${FRIENDBOT_URL}/?addr=${encodeURIComponent(address)}`);
  if (res.ok) return;
  // 400 = "op_already_exists" / account already funded. Anything else is a real error.
  if (res.status === 400) return;
  throw new Error(`friendbot funding failed for ${address}: HTTP ${res.status}`);
}
