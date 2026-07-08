/** Class 1 page — the trustline as consent. Create the cBRL trustline, then see the balance. */
import { Operation } from "@stellar/stellar-sdk";
import { useStore } from "../store.js";
import { cBRL } from "../lib/assets.js";
import { Button, Card, Stat } from "../components/ui.js";

export function Trustline() {
  const { balances, sendThen, busy } = useStore();
  const hasTrust = balances?.cbrl !== null && balances?.cbrl !== undefined;

  return (
    <div className="grid gap-4">
      <Card title="1 · Trustline: o consentimento">
        <p className="mb-4 text-sm text-black/70 dark:text-white/70">
          Um ativo é uma promessa do emissor; uma <strong>trustline</strong> é o seu consentimento em
          segurá-lo. Sem ela, um <code>payment</code> de cBRL para você falha com <code>op_no_trust</code>.
        </p>
        <div className="mb-4 grid grid-cols-2 gap-3">
          <Stat label="XLM" value={balances ? Number(balances.xlm).toFixed(2) : "—"} />
          <Stat label="cBRL" value={hasTrust ? Number(balances!.cbrl).toFixed(2) : "sem trustline"} />
        </div>
        {!hasTrust ? (
          <Button
            disabled={!!busy}
            onClick={() => sendThen("Criando trustline cBRL", () => [Operation.changeTrust({ asset: cBRL })])}
          >
            Criar trustline cBRL
          </Button>
        ) : (
          <p className="text-sm text-mint">✓ Trustline ativa — você pode receber cBRL.</p>
        )}
      </Card>
      <p className="px-1 text-xs text-black/50 dark:text-white/50">
        cBRL é um ativo fictício de testnet, sem lastro. Emissor: <code>{cBRL.getIssuer().slice(0, 8)}…</code>
      </p>
    </div>
  );
}
