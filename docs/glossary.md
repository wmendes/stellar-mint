# Glossary

Shared vocabulary for the course, so terms mean the same thing across all three classes. Market terms are
kept in their original (untranslated) form, as in the decks.

**Asset (classic / credit asset)** — A token on Stellar's base protocol, identified by the pair
`CODE:ISSUER`. Two assets with the same code but different issuers are **different assets**. Example:
`cBRL:GDCG…`.

**Issuer** — The account that creates an asset. Its public key is half the asset's identity. It holds all
authority: it mints (by paying the asset out), sets flags, authorizes/freezes trustlines, claws back, and
can lock itself.

**Distributor** — An account that holds the *circulating supply*, kept separate from the issuer (best
practice). Distributing from a separate account is what makes "lock the issuer" meaningful.

**Trustline** — A holder's explicit *consent* to hold a given asset, created with `changeTrust`. Until it
exists, the holder cannot receive the asset (paying them fails with `op_no_trust`). It has a **limit** and
costs one **base reserve** (0.5 XLM) in minimum balance.

**Base reserve / minimum balance** — Every Stellar account must keep a minimum XLM balance that grows with
each subentry (trustline, offer, etc.). Adding a trustline raises it by 0.5 XLM; too low and ops fail with
`op_low_reserve`.

**`op_no_trust`** — The operation result code when you try to pay an asset to an account that has no
trustline for it. The #1 beginner failure; the whole transaction fails.

**Authorization flags** — Issuer-account flags that encode control:
- **`AUTH_REQUIRED`** — trustlines must be explicitly authorized by the issuer before use.
- **`AUTH_REVOCABLE`** — the issuer can freeze (deauthorize) a trustline; prerequisite for clawback.
- **`AUTH_CLAWBACK_ENABLED`** — the issuer can claw back balances (binds only trustlines opened *after*).
- **`AUTH_IMMUTABLE`** — locks the flag set permanently; flags can never change again.

**Authorize / freeze (a trustline)** — With `AUTH_REQUIRED`/`AUTH_REVOCABLE`, the issuer uses
`setTrustLineFlags` to authorize a holder (`authorized: true`) or freeze them (`authorized: false`).

**Clawback** — An issuer operation (`clawback`) that removes a balance of the asset from a holder's
account and destroys it. Requires `AUTH_CLAWBACK_ENABLED` **and** binds only trustlines opened after the
flag was set — it is **not retroactive**.

**Lock the issuer** — Setting the issuer account's `masterWeight` to 0 (with no other signers), so it can
never sign again. The supply becomes credibly **fixed**. **Irreversible.**

**Stablecoin** — An asset intended to track the value of an external unit (here, a fictional BRL). Real
regulated stablecoins (USDC-style) use exactly these flags for compliance (authorize/freeze/clawback).

**SAC (Stellar Asset Contract)** — A Soroban contract that exposes a classic asset to smart contracts. Out
of scope here (this course is classic-only, D1); the sibling `stellar-album` covers the Soroban side.

**Liquidity pool / AMM** — A native, on-chain automated market maker holding reserves of two assets and
pricing swaps by a constant-product formula `x·y = k`. No order book, no account decides the price.

**Pool share** — A `LiquidityPoolAsset` representing a stake in a pool. You hold it via a trustline; you
mint it by depositing both assets (`liquidityPoolDeposit`) and burn it by withdrawing
(`liquidityPoolWithdraw`).

**Canonical asset order** — The protocol requires a pool's two reserve assets to be in a fixed sorted
order (`Asset.compare`). Construct a `LiquidityPoolAsset` out of order and it throws.

**Path payment** — A payment that converts one asset to another along a *path* of pools/order books.
`pathPaymentStrictSend` fixes the amount sent and guarantees a minimum received (`destMin`, slippage
protection); `pathPaymentStrictReceive` fixes the amount received.

**Slippage** — The difference between the expected and actual exchange rate on a swap, worse in thin
pools. `destMin` caps how bad it can get before the op fails.

**Impermanent loss** — The opportunity cost a liquidity provider bears when the pool's price moves versus
just holding the two assets. Real for a pegged pair in a thin constant-product pool.

**Friendbot** — A testnet service that creates and funds a new account with XLM for free.

**Horizon** — Stellar's REST API. The primary interface here for classic operations, trustline/asset
state, liquidity pools, and path-finding (decisions.md D4).
