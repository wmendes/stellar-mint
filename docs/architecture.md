# Architecture

How `stellar-mint` is put together: three accounts, one (well, two) assets, and a thin layer of
operation builders. No smart contracts — this is the classic Stellar base protocol (decisions.md D1).

---

## The three accounts (the authority model)

The whole course revolves around **who holds which key** (decisions.md D6). Keys live in a gitignored
keystore (`.keystore.json`), created by `npm run bootstrap`.

```
issuer  ── payment ──►  distributor  ── payment ──►  user
  │                                                    │
  │  the AUTHORITY                     the FLOAT        the HOLDER
  │  (CODE:ISSUER identity)            (circulating)    (consents via trustline)
  │
  └── setOptions(setFlags), setTrustLineFlags, clawback, setOptions(masterWeight:0)
      ▲ every control lever is an operation SOURCED FROM THE ISSUER account
```

| Account | Role | Holds authority over |
|---|---|---|
| **issuer** | The mint. Its public key is half the asset's identity (`CODE:ISSUER`). | Minting (via payment), all flags, authorize/freeze, clawback, and locking itself. |
| **distributor** | Holds the circulating supply, separated from the issuer. | Nothing special — an ordinary holder that happens to hold the float. |
| **user** | A holder / trader. | Its own trustlines and balances (holder sovereignty). |

The key insight the accounts make concrete: **an asset issuer's power is exactly the power to source
certain operations from the issuer account.** Lock that account (`masterWeight: 0`) and the power is gone.

---

## The asset(s)

- **`cBRL`** — the community stablecoin. Identity: `cBRL:<issuer pubkey>`. A *credit* asset (needs a
  trustline), 1–4 char code (`credit_alphanum4`).
- **`USDx`** — a self-issued mock USD for the Class-3 pool (decisions.md D7). Issued by the same issuer
  account for the demo; in reality USDx would be a *different* issuer (that's the Class-1 point: identity
  is the issuer, not the code).
- **`cBRL/USDx` pool share** — a `LiquidityPoolAsset`. Its two reserves must be in **canonical sorted
  order** (`Asset.compare`), or constructing it throws — a real first-timer gotcha (Class 3).

Assets are always resolved from the keystore (`src/lib/asset.ts` → `resolveAssets`), never hard-coded,
because identity depends on the issuer key.

---

## The operation modules

Each file in [`src/operations/`](../src/operations/) is a thin builder returning an **unsigned**
operation (or a small list). Signing is injected by the caller — a keystore `Keypair` in scripts, a
wallet in the frontend (decisions.md D3/D8). This is the classic analogue of the album's generated-client
`signAndSend` seam.

| Module | Builds | Class |
|---|---|---|
| `trustline.ts` | `changeTrust` (add / set limit / remove), plus a `checkTrustline` reader | 1 |
| `issue.ts` | `payment` (distribution) | 1 |
| `flags.ts` | `setOptions` set/clear issuer flags; `setTrustLineFlags` (authorize / freeze); `setOptions({ masterWeight: 0 })` (lock) | 2 |
| `clawback.ts` | `clawback` (and `clawbackClaimableBalance`) | 2 |
| `amm.ts` | pool-share `changeTrust`, `liquidityPoolDeposit`, `liquidityPoolWithdraw` | 3 |
| `swap.ts` | `pathPaymentStrictSend`, and `findPath` via Horizon `strictSendPaths` | 3 |

The service layer under [`src/lib/`](../src/lib/) is shared by every script (and mirrored in the
frontend):

| Module | Responsibility |
|---|---|
| `network.ts` | Env config (Horizon URL, passphrase, friendbot) + the `assertTestnet` guard. |
| `horizon.ts` | The `Horizon.Server`, the single `submit(tx)` seam, and `friendlyError` / `opResultCodes`. |
| `tx.ts` | `send(source, ops, extraSigners)` — build + sign + submit. |
| `keys.ts` | The keystore (issuer / distributor / user roles). |
| `friendbot.ts` | `ensureFunded` (idempotent testnet funding). |
| `asset.ts` | `resolveAssets` — cBRL, USDx, the pool, and the pool id. |
| `config.ts` / `artifacts.ts` | The `asset.config.ts` type + the generated `asset.artifacts.json`. |

---

## The issue order (why ordering is the lesson)

`scripts/issue.ts` applies `asset.config.ts` in a fixed order (decisions.md D11):

```
1. set issuer flags        (AUTH_REQUIRED | AUTH_REVOCABLE | AUTH_CLAWBACK_ENABLED)
2. trustlines              (distributor, then user — consent must exist before receiving)
3. authorize trustlines    (required because AUTH_REQUIRED gates them)
4. distribute              (issuer → distributor → user)
5. (optional) lock issuer  (masterWeight: 0 — irreversible; only when config says so)
```

**Flags before distribution** is not a style choice: clawback only binds trustlines opened *after* the
flag is set (the Class-2 bug). Distribute first and the tokens are permanently un-clawbackable. The
ordering *is* the authority lesson.

---

## What we deliberately don't have

No Cargo workspace, no WASM, no generated bindings, no in-place "upgrade" (assets aren't code), and no
local simulator — the reproduce checks run on live testnet (decisions.md D9). If you're looking for the
Soroban / smart-contract version of this material, that's the sibling `stellar-album` course.
