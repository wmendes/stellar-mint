/**
 * Global store: wallet session + on-chain reads + the run/sendThen/friendlyError resilience helpers
 * (reused from the album). `run` wraps any async action with busy/error state; `sendThen` builds ops,
 * submits them via the wallet, and refreshes balances.
 */
import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import type { xdr } from "@stellar/stellar-sdk";
import * as wallet from "./lib/wallet.js";
import { ensureFunded } from "./lib/friendbot.js";
import { buildSignSubmit, loadBalances, loadPool, friendlyError, type Balances, type PoolInfo } from "./lib/horizon.js";
import { cBRL, USDx, pool } from "./lib/assets.js";
import { POOL_ID } from "./lib/network.js";

interface StoreValue {
  address: string | null;
  busy: string | null;
  error: string | null;
  balances: Balances | null;
  poolInfo: PoolInfo | null;
  poolId: string;
  connect: () => Promise<void>;
  disconnect: () => void;
  clearError: () => void;
  run: (label: string, fn: () => Promise<void>) => Promise<void>;
  sendThen: (label: string, build: (address: string) => xdr.Operation[]) => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<StoreValue | null>(null);

const resolvedPoolId = POOL_ID || pool().id;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [balances, setBalances] = useState<Balances | null>(null);
  const [poolInfo, setPoolInfo] = useState<PoolInfo | null>(null);

  const refresh = useCallback(async () => {
    const [b, p] = await Promise.all([
      address ? loadBalances(address, cBRL, USDx) : Promise.resolve(null),
      loadPool(resolvedPoolId),
    ]);
    setBalances(b);
    setPoolInfo(p);
  }, [address]);

  useEffect(() => {
    wallet.restore().then((addr) => {
      if (addr) setAddress(addr);
    });
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = useCallback(async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      setError(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }, []);

  const connect = useCallback(
    () =>
      run("Conectando", async () => {
        const addr = await wallet.connect();
        await ensureFunded(addr); // free testnet XLM so the user can act immediately
        setAddress(addr);
      }),
    [run],
  );

  const disconnect = useCallback(() => {
    wallet.disconnect();
    setAddress(null);
    setBalances(null);
  }, []);

  const sendThen = useCallback(
    (label: string, build: (address: string) => xdr.Operation[]) =>
      run(label, async () => {
        if (!address) throw new Error("Conecte a carteira primeiro.");
        await buildSignSubmit(address, build(address));
        await refresh();
      }),
    [address, run, refresh],
  );

  const value: StoreValue = {
    address,
    busy,
    error,
    balances,
    poolInfo,
    poolId: resolvedPoolId,
    connect,
    disconnect,
    clearError: () => setError(null),
    run,
    sendThen,
    refresh,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used within StoreProvider");
  return v;
}
