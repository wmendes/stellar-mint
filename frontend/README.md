# stellar-mint — frontend

Holder-facing dApp for the course (decisions.md D15): connect a testnet wallet, create a `cBRL`
trustline (Class 1), and provide liquidity / swap in the `cBRL/USDx` pool (Class 3). Issuer control ops
(authorize / freeze / clawback / lock) stay in the repo's `scripts/` — they belong to the issuer, not a
per-user browser app.

## Stack

Vite + React + TypeScript + Tailwind v4, `@stellar/stellar-sdk` (Horizon), and
`@creit.tech/stellar-wallets-kit` for multi-wallet connect/sign. Reuses the album's service-layer
patterns: `lib/wallet.ts`, `lib/friendbot.ts`, and the `store.tsx` `run` / `sendThen` / `friendlyError`
resilience helpers.

## Run

```bash
cp .env.local.example .env.local     # fill VITE_* from ../asset.artifacts.json (after npm run bootstrap)
npm install
npm run dev                          # http://localhost:5173
```

`npm run build` runs `tsc --noEmit && vite build`. Deploy to Vercel (see `vercel.json`); set the `VITE_*`
vars in the Vercel project — never commit `.env.local`.

## Note on governed cBRL

If the issued `cBRL` has `AUTH_REQUIRED` set (Class 2), an arbitrary connected wallet cannot receive it
until the issuer authorizes its trustline. For a self-serve frontend demo, point the app at an
**ungoverned** issuance (no auth flags), or add an issuer-side authorization/airdrop step in `scripts/`.
The trustline and pool/swap flows themselves work regardless.
