# Bootstrap & Issue

How the world gets set up, and the order the asset is created in. Two commands do it; this doc explains
what each does and why the order matters.

---

## `npm run bootstrap`

`scripts/bootstrap.ts`:

1. Guards that we're on testnet (`assertTestnet`).
2. Loads the keystore, or creates a fresh one (`.keystore.json`) with three random keypairs —
   **issuer**, **distributor**, **user** (decisions.md D6).
3. Funds each account via **friendbot** (idempotent — safe to re-run).
4. Resolves the assets (`cBRL`, `USDx`) and the `cBRL/USDx` pool id, and writes `asset.artifacts.json`
   (account pubkeys, canonical `CODE:ISSUER`, pool id, run history).

After this you have three funded testnet accounts and a record of the asset identities.

---

## `npm run issue`

`scripts/issue.ts` applies `asset.config.ts` **in a fixed order** (decisions.md D11). The order is the
lesson, not an implementation detail:

```
1. FLAGS       set issuer flags: AUTH_REQUIRED | AUTH_REVOCABLE | AUTH_CLAWBACK_ENABLED
                 └─ MUST happen before distribution: clawback only binds trustlines
                    opened AFTER the flag is set. Distribute first → tokens are
                    permanently un-clawbackable.
2. TRUSTLINES  distributor and user changeTrust(cBRL)   (consent must exist before receiving)
3. AUTHORIZE   issuer authorizes those trustlines        (required because AUTH_REQUIRED gates them)
4. DISTRIBUTE  issuer → distributor (totalSupply); distributor → user (userGrant)
               issuer → user (USDx userGrant)
5. LOCK        if config.stablecoin.lockIssuer: setOptions({ masterWeight: 0 })
                 └─ IRREVERSIBLE. Only runs when the config explicitly asks for it.
```

> **Why flags first is non-negotiable:** it is exactly the bug Class 2 teaches. If you enable clawback
> *after* distributing, the already-issued balances can never be clawed back — the authority was encoded
> too late. `issue.ts` enforces the correct ordering so the happy path models the lesson.

The lock step is opt-in (`lockIssuer: false` by default) because it is irreversible and would prevent any
further issuance or re-runs.

---

## Resetting

Testnet is disposable. To start over from clean identities, delete `.keystore.json` and
`asset.artifacts.json` and re-run `npm run bootstrap`. (New random accounts are generated and funded.) The
artifacts file keeps a `history` array so prior runs are not silently lost.

---

## The reproduce scripts

Each class's `scripts/reproduce/class-N.ts` is self-contained: it bootstraps/loads accounts and runs that
class's flow end-to-end, asserting the expected on-chain outcomes (and the expected *failures*, like
`op_no_trust`). They hit live testnet and are the acceptance gate for each class (decisions.md D9/D13).
See each [class syllabus](curriculum/) for the exact steps.
