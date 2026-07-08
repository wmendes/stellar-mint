# Frontend & Testnet

The holder-facing dApp and how it talks to testnet. The frontend deliberately reuses the sibling
`stellar-album` frontend's proven service-layer patterns (decisions.md D15).

---

## Stack

- **Vite + React + TypeScript + Tailwind CSS v4** — a client-only SPA (no server).
- **`@stellar/stellar-sdk`** for building transactions and reading state from **Horizon**.
- **`@creit.tech/stellar-wallets-kit`** for multi-wallet connect + signing (Freighter et al.).

## What v1 does (holder-facing)

The frontend models the **holder's** side of the spectrum (decisions.md D15):

- **Connect** a testnet wallet; auto-fund it via friendbot on first connect.
- **Trustline (Class 1):** establish/inspect a `cBRL` trustline — consent, visualized.
- **Pool (Class 3):** deposit `cBRL/USDx` liquidity and swap between them via a path payment.

The **issuer control ops** (authorize / freeze / clawback / lock) stay in `scripts/` — they require the
connected wallet to *be the issuer*, and they are irreversible/destructive, so they don't belong behind a
browser button in a per-user app. An optional read-only `IssuerConsole` page can *display* flag state.

## Config / how it reads the network

The frontend reads contract-free config from `VITE_*` env vars in `frontend/.env.local`:

```
VITE_HORIZON_URL=https://horizon-testnet.stellar.org
VITE_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
VITE_CBRL_ISSUER=G...        # issuer pubkey (from asset.artifacts.json)
VITE_USDX_ISSUER=G...
VITE_POOL_ID=...
```

These come straight from `asset.artifacts.json` after `npm run bootstrap`/`issue`. (A small script can
sync them; for now copy from the artifacts file.) The app never reads the keystore — it signs with the
connected wallet, not stored secrets.

## Reused patterns from the album

The parts copied ~verbatim (they are asset-agnostic):

- `lib/wallet.ts` — Stellar Wallets Kit connect/restore/disconnect, persisting only the wallet id.
- `lib/friendbot.ts` — `ensureFunded`.
- `store.tsx` — the Context store with `run(label, fn)` / `sendThen(label, build)` / `friendlyError(e)`
  resilience helpers (busy/error state, retry, and never surfacing `[object Object]`).

Swapped for this course: `lib/horizon.ts` (a `Horizon.Server` + `submit()` seam) replaces the album's
generated-client layer, and `lib/assets.ts` builds `cBRL`/`USDx`/the pool from env instead of contract ids.

## Testnet notes

- **Friendbot CORS:** call friendbot directly (as the album does); it funds new accounts for free.
- **Reserves:** each trustline (including the pool-share trustline) costs 0.5 XLM of minimum balance —
  friendbot's starting balance covers the handful this app creates.
- **Deploy:** Vercel (`framework: vite`, SPA rewrite to `/index.html`); `VITE_*` vars set in the Vercel
  project, never committed.
