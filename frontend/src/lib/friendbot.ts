/** Auto-fund a new testnet account (idempotent). Reused from the album pattern. */
import { FRIENDBOT_URL } from "./network.js";

export async function ensureFunded(address: string): Promise<void> {
  const res = await fetch(`${FRIENDBOT_URL}/?addr=${encodeURIComponent(address)}`);
  if (res.ok || res.status === 400) return; // 400 = already exists
  throw new Error(`friendbot funding failed: HTTP ${res.status}`);
}
