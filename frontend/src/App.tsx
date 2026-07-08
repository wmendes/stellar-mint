import { useState } from "react";
import { useStore } from "./store.js";
import { Trustline } from "./pages/Trustline.js";
import { Pool } from "./pages/Pool.js";
import { Button, Toast } from "./components/ui.js";
import { isConfigured } from "./lib/network.js";

type Tab = "trustline" | "pool";

export default function App() {
  const { address, connect, disconnect, busy } = useStore();
  const [tab, setTab] = useState<Tab>("trustline");

  return (
    <div className="mx-auto min-h-screen max-w-xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-black tracking-tight">Stellar Mint</h1>
          <p className="text-sm text-black/50 dark:text-white/50">cBRL · o espectro de controle</p>
        </div>
        {address ? (
          <button
            onClick={disconnect}
            className="rounded-full bg-black/5 px-3 py-1.5 font-mono text-xs hover:bg-black/10 dark:bg-white/10"
            title="Desconectar"
          >
            {address.slice(0, 4)}…{address.slice(-4)}
          </button>
        ) : (
          <Button disabled={!!busy} onClick={connect}>
            Conectar carteira
          </Button>
        )}
      </header>

      {!isConfigured && (
        <div className="mb-6 rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm">
          Configure <code>frontend/.env.local</code> (VITE_CBRL_ISSUER, VITE_USDX_ISSUER, VITE_POOL_ID) a
          partir de <code>asset.artifacts.json</code> após <code>npm run bootstrap</code>.
        </div>
      )}

      {!address ? (
        <div className="rounded-2xl border border-black/10 bg-white/60 p-8 text-center dark:border-white/10 dark:bg-white/5">
          <p className="mb-4 text-black/70 dark:text-white/70">
            Conecte uma carteira de testnet para criar uma trustline de cBRL e negociar no pool.
          </p>
          <Button disabled={!!busy} onClick={connect}>
            Conectar carteira
          </Button>
        </div>
      ) : (
        <>
          <nav className="mb-4 flex gap-2">
            <TabButton active={tab === "trustline"} onClick={() => setTab("trustline")}>
              Trustline
            </TabButton>
            <TabButton active={tab === "pool"} onClick={() => setTab("pool")}>
              Pool / Swap
            </TabButton>
          </nav>
          {tab === "trustline" ? <Trustline /> : <Pool />}
        </>
      )}

      <Toast />
    </div>
  );
}

function TabButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
        active ? "bg-brand text-white" : "bg-black/5 hover:bg-black/10 dark:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}
