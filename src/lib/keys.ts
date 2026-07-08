/**
 * The keystore: the three account roles the course revolves around (decisions.md D6).
 *
 *   issuer      — the authority. Its address IS half of the asset's identity (CODE:ISSUER).
 *                 Whoever holds this key controls the asset (mint, flags, freeze, clawback, lock).
 *   distributor — holds the *circulating* supply. Separating it from the issuer is the canonical
 *                 issuance best practice and makes "lock the issuer" meaningful.
 *   user        — a holder. Consents to the asset with a trustline, receives it, trades it.
 *
 * Keys live in a gitignored JSON file (KEYSTORE_PATH). This is a **testnet** keystore of throwaway
 * keys — never reuse this pattern for mainnet secrets.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { Keypair } from "@stellar/stellar-sdk";
import { KEYSTORE_PATH } from "./network.js";

export type Role = "issuer" | "distributor" | "user";
export const ROLES: Role[] = ["issuer", "distributor", "user"];

type Keystore = Record<Role, string>; // role -> secret seed (S...)

/** Generate a fresh keystore (new random keypairs) and persist it. */
export function createKeystore(): Record<Role, Keypair> {
  const kps = Object.fromEntries(ROLES.map((r) => [r, Keypair.random()])) as Record<Role, Keypair>;
  const store = Object.fromEntries(ROLES.map((r) => [r, kps[r].secret()])) as Keystore;
  writeFileSync(KEYSTORE_PATH, JSON.stringify(store, null, 2) + "\n");
  return kps;
}

/** Load the keystore from disk. Throws if it doesn't exist (run `npm run bootstrap` first). */
export function loadKeystore(): Record<Role, Keypair> {
  if (!existsSync(KEYSTORE_PATH)) {
    throw new Error(
      `No keystore at ${KEYSTORE_PATH}. Run \`npm run bootstrap\` to create + fund testnet accounts.`,
    );
  }
  const store = JSON.parse(readFileSync(KEYSTORE_PATH, "utf8")) as Keystore;
  return Object.fromEntries(ROLES.map((r) => [r, Keypair.fromSecret(store[r])])) as Record<
    Role,
    Keypair
  >;
}

/** Load the keystore if present, otherwise create a fresh one. Used by bootstrap. */
export function loadOrCreateKeystore(): Record<Role, Keypair> {
  return existsSync(KEYSTORE_PATH) ? loadKeystore() : createKeystore();
}
