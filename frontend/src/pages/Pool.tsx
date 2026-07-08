/** Class 3 page — the AMM. Trust the pool share, provide liquidity, and swap USDx → cBRL. */
import { useState } from "react";
import { Operation, Asset } from "@stellar/stellar-sdk";
import { useStore } from "../store.js";
import { cBRL, USDx, pool } from "../lib/assets.js";
import { Button, Card, Field, Stat } from "../components/ui.js";

const { asset: poolAsset } = pool();

function reserve(reserves: Record<string, string> | undefined, asset: Asset): string {
  if (!reserves) return "—";
  return reserves[`${asset.getCode()}:${asset.getIssuer()}`] ?? "0";
}

export function Pool() {
  const { poolInfo, poolId, sendThen, busy, balances } = useStore();
  const [depCbrl, setDepCbrl] = useState("5000");
  const [depUsdx, setDepUsdx] = useState("1000");
  const [swapAmt, setSwapAmt] = useState("100");

  const hasPoolTrust = balances !== null; // simplification; a dedicated read could confirm the share trustline

  const deposit = () => {
    // Amounts must be placed in the pool's canonical (sorted) A/B slots.
    const aIsCbrl = Asset.compare(cBRL, USDx) <= 0;
    const maxAmountA = aIsCbrl ? depCbrl : depUsdx;
    const maxAmountB = aIsCbrl ? depUsdx : depCbrl;
    return sendThen("Depositando liquidez", () => [
      Operation.changeTrust({ asset: poolAsset }),
      Operation.liquidityPoolDeposit({
        liquidityPoolId: poolId,
        maxAmountA,
        maxAmountB,
        minPrice: "0.0000001",
        maxPrice: "10000000",
      }),
    ]);
  };

  const swap = () =>
    sendThen("Trocando USDx → cBRL", (address) => [
      Operation.pathPaymentStrictSend({
        sendAsset: USDx,
        sendAmount: swapAmt,
        destination: address,
        destAsset: cBRL,
        destMin: "0.0000001", // teaching demo: no slippage floor; set higher in production
        path: [],
      }),
    ]);

  return (
    <div className="grid gap-4">
      <Card title="3 · Pool cBRL / USDx (AMM x·y=k)">
        <p className="mb-4 text-sm text-black/70 dark:text-white/70">
          No pool, o preço não é decisão de conta nenhuma — é a fórmula <code>x·y=k</code>. Deposite
          liquidez e troque; cada swap move o preço ao longo da curva.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Reserva cBRL" value={Number(reserve(poolInfo?.reserves, cBRL)).toLocaleString()} />
          <Stat label="Reserva USDx" value={Number(reserve(poolInfo?.reserves, USDx)).toLocaleString()} />
        </div>
        {!poolInfo && (
          <p className="mt-3 text-sm text-black/50 dark:text-white/50">
            Pool ainda não criado — o primeiro depósito o cria e fixa o preço.
          </p>
        )}
      </Card>

      <Card title="Prover liquidez">
        <div className="grid grid-cols-2 gap-3">
          <Field label="cBRL" value={depCbrl} onChange={(e) => setDepCbrl(e.target.value)} />
          <Field label="USDx" value={depUsdx} onChange={(e) => setDepUsdx(e.target.value)} />
        </div>
        <div className="mt-3">
          <Button disabled={!!busy || !hasPoolTrust} onClick={deposit}>
            Depositar
          </Button>
        </div>
      </Card>

      <Card title="Trocar (strict-send)">
        <Field label="USDx a enviar" value={swapAmt} onChange={(e) => setSwapAmt(e.target.value)} />
        <div className="mt-3">
          <Button disabled={!!busy || !hasPoolTrust} onClick={swap}>
            Trocar por cBRL
          </Button>
        </div>
      </Card>
    </div>
  );
}
