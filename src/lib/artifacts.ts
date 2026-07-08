/**
 * asset.artifacts.json — the generated record of what exists on-chain (decisions.md D10).
 *
 * The analogue of the album's `caatinga.artifacts.json`: it captures the account public keys, the
 * canonical `CODE:ISSUER` identity of each asset, the pool id, and a `history` of past runs. It is
 * generated (by bootstrap/issue) — do not hand-edit.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import type { Role } from "./keys.js";

const ARTIFACTS_PATH = "./asset.artifacts.json";

export interface Artifacts {
  network: string;
  updatedAt: string;
  accounts: Record<Role, string>; // role -> public key (G...)
  assets: {
    stablecoin: string; // CODE:ISSUER
    usd: string; // CODE:ISSUER
  };
  poolId: string;
  history: Array<{
    at: string;
    note: string;
  }>;
}

export function readArtifacts(): Artifacts | null {
  if (!existsSync(ARTIFACTS_PATH)) return null;
  return JSON.parse(readFileSync(ARTIFACTS_PATH, "utf8")) as Artifacts;
}

/** Write artifacts, appending a note to the run history (preserving prior history). */
export function writeArtifacts(next: Omit<Artifacts, "updatedAt" | "history">, note: string): void {
  const prev = readArtifacts();
  const now = new Date().toISOString();
  const artifacts: Artifacts = {
    ...next,
    updatedAt: now,
    history: [...(prev?.history ?? []), { at: now, note }],
  };
  writeFileSync(ARTIFACTS_PATH, JSON.stringify(artifacts, null, 2) + "\n");
}
