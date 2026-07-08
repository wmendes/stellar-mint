# Issuance, Supply & the Peg

The numbers behind `asset.config.ts`, and the honest story about what a "stablecoin" on Stellar does and
does not guarantee.

---

## The supply model

`cBRL` is minted the classic way: the issuer **pays** the asset to the distributor. There is no "mint"
function — on classic Stellar, *issuing is just a payment from the issuer account*, and the total supply
is simply the sum of all balances not held by the issuer.

From `asset.config.ts`:

| Quantity | Value | Meaning |
|---|---|---|
| `stablecoin.totalSupply` | `1000000` | cBRL paid issuer → distributor (the initial float). |
| `stablecoin.userGrant` | `500` | cBRL paid distributor → user in the demos. |
| `usd.userGrant` | `1000` | USDx paid issuer → user (for liquidity + swaps). |
| `pool.seed` | `5000 cBRL : 1000 USDx` | Initial pool deposit → sets the price at **1 USDx ≈ 5 cBRL**. |
| `pool.fee` | `30` | 0.30% — `LiquidityPoolFeeV18`, the only fee the protocol allows. |

Total supply after issue = `totalSupply` (held across distributor + user), because the issuer's own
balance never counts toward supply.

---

## Where control sits (supply edition)

- **Before locking:** supply is **unbounded** — whoever holds the issuer key can pay more cBRL into
  existence at any time. "1 cBRL = 1 BRL" is a *promise*, backed by nothing on-chain.
- **After `lockIssuer: true`:** the issuer's `masterWeight` is 0, so it can never sign another payment.
  Supply is **credibly fixed** at whatever was already issued. This is the strongest on-chain guarantee a
  classic asset can make about its own quantity — and it is **irreversible** (decisions.md D14).

That trade — a fixed-supply guarantee in exchange for the ability to ever mint, rotate keys, or fix a
mistake — is the emotional center of Class 2.

---

## The peg is off-chain (the honest limit)

Nothing on-chain proves that 1 cBRL is worth 1 BRL. A real fiat-backed stablecoin maintains its peg with
**off-chain reserves** (bank deposits) and **attestations/audits**, plus on-chain **compliance controls**
(authorize/freeze/clawback) to satisfy regulators. Stellar gives you the *control levers* (Class 2); it
does not give you the *reserves* or the *audit*. `cBRL` here is a fictional, testnet-only teaching asset
with **no backing whatsoever**.

This is deliberately the gap Class 1 ends on ("a bare promise with no on-chain backing") and Class 2
partially closes (a credible supply cap via locking), while being honest that the peg itself always lives
off-chain.

---

## Repointing to real USDC

For Class 3 we pair against a self-issued mock `USDx` so the pool is reproducible and self-funding
(decisions.md D7). To use Circle's **real testnet USDC** instead, point `asset.config.ts`'s `usd` block at
the real issuer:

```
USDC testnet issuer: GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5
```

and skip the USDx grant step (you'd acquire testnet USDC from its own faucet/anchor instead). Expect the
pool demos to depend on that external liquidity and to be less deterministic.
