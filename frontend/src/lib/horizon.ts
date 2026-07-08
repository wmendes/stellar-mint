/**
 * Horizon client + build/sign/submit seam for the browser.
 *
 * Operations are built here, signed by the connected wallet (wallet.ts), and submitted. This is the
 * frontend twin of the scripts' src/lib/tx.ts — the same build/sign/submit shape, different signer.
 */
import { Horizon, TransactionBuilder, BASE_FEE } from "@stellar/stellar-sdk";
import type { xdr, Asset } from "@stellar/stellar-sdk";
import { HORIZON_URL, NETWORK_PASSPHRASE } from "./network.js";
import { signTransaction } from "./wallet.js";

export const server = new Horizon.Server(HORIZON_URL);

/** Build a transaction from the source account + ops, sign with the wallet, submit. */
export async function buildSignSubmit(sourceAddress: string, ops: xdr.Operation[]) {
  const account = await server.loadAccount(sourceAddress);
  const builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  });
  for (const op of ops) builder.addOperation(op);
  const tx = builder.setTimeout(180).build();
  const signedXdr = await signTransaction(tx.toXDR());
  const signed = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  return server.submitTransaction(signed);
}

export interface Balances {
  xlm: string;
  cbrl: string | null; // null = no trustline
  usdx: string | null;
}

/** Read XLM + cBRL + USDx balances for an account (null when no trustline exists). */
export async function loadBalances(address: string, cBRL: Asset, USDx: Asset): Promise<Balances> {
  const acc = await server.loadAccount(address);
  const find = (asset: Asset) =>
    acc.balances.find(
      (b) =>
        "asset_code" in b &&
        "asset_issuer" in b &&
        b.asset_code === asset.getCode() &&
        b.asset_issuer === asset.getIssuer(),
    )?.balance ?? null;
  const xlm = acc.balances.find((b) => b.asset_type === "native")?.balance ?? "0";
  return { xlm, cbrl: find(cBRL), usdx: find(USDx) };
}

export interface PoolInfo {
  reserves: Record<string, string>;
  totalShares: string;
}

export async function loadPool(poolId: string): Promise<PoolInfo | null> {
  try {
    const p = await server.liquidityPools().liquidityPoolId(poolId).call();
    const reserves: Record<string, string> = {};
    for (const r of p.reserves) reserves[r.asset] = r.amount;
    return { reserves, totalShares: p.total_shares };
  } catch {
    return null; // pool not created yet
  }
}

/** Human-readable error, digging out Horizon result codes; never `[object Object]`. */
export function friendlyError(e: unknown): string {
  const codes = (e as { response?: { data?: { extras?: Extras } } })?.response?.data?.extras
    ?.result_codes;
  if (codes) {
    const parts: string[] = [];
    if (codes.transaction && codes.transaction !== "tx_failed") parts.push(codes.transaction);
    if (codes.operations?.length) parts.push(codes.operations.join(", "));
    if (parts.length) return humanize(parts.join(" · "));
  }
  const msg = (e as { message?: string })?.message;
  if (typeof msg === "string" && msg) return humanize(msg);
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}

function humanize(s: string): string {
  if (/cancel|reject|denied|closed/i.test(s)) return "Assinatura cancelada na carteira.";
  if (/op_no_trust/.test(s)) return "Sem trustline: crie a trustline do cBRL antes de receber.";
  if (/op_underfunded|tx_insufficient_balance|op_low_reserve/.test(s))
    return "Saldo insuficiente (ou reserva mínima de XLM).";
  if (/op_not_authorized|src_not_authorized/.test(s)) return "Trustline não autorizada / congelada pelo emissor.";
  if (/op_bad_price/.test(s)) return "Faixa de preço do depósito fora do preço atual do pool.";
  return s;
}

interface Extras {
  result_codes?: { transaction?: string; operations?: string[] };
}
