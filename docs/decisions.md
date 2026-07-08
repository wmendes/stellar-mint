# Decision Log

ADR-style record of the decisions made while designing `stellar-mint`, and *why*. Each entry is a
decision you'd otherwise have to re-derive. Decks reference these by id (D1…Dn).

---

## D1 — Classic Stellar assets, not Soroban contracts
**Decision:** Teach the base protocol's built-in asset primitives (issuance, trustlines, flags,
clawback, the native AMM), with no custom smart-contract code.
**Why:** The entire subject — the issuer's role, trustlines, asset control, stablecoins, liquidity
pools — is expressed *declaratively* by the protocol. A Soroban contract would hide the exact authority
model we want to make visible. This is the deliberate inverse of the sibling `stellar-album` course
(whose D1 chose Soroban); the two courses are complementary, not overlapping.
**Consequence:** No Rust/WASM workspace, no generated bindings; the frontend talks to Horizon directly.

## D2 — Testnet target, friendbot funding
**Decision:** Everything runs on Stellar **testnet**; new accounts are funded by friendbot.
**Why:** Free, resettable accounts make it safe to demonstrate *destructive, irreversible* control ops
(freeze, clawback, and lock-the-issuer). A hard guard (`assertTestnet`) refuses to run against the
public network.

## D3 — TypeScript + `@stellar/stellar-sdk` as the reproducible core
**Decision:** The hands-on artifact is TypeScript scripts using `@stellar/stellar-sdk`, run with `tsx`.
The per-class "Reproduce this" checks are `npm run reproduce:class-N`.
**Why:** One language across scripts and the React frontend; typed operation builders; and the same
build/sign/submit shape everywhere. (Not the `stellar` CLI, not Python — this mirrors the album's TS
frontend stack and lets the `src/lib` service layer be shared with the browser.)

## D4 — Horizon is the primary API
**Decision:** Use Horizon (REST) for classic operations and reads.
**Why:** Classic operations, trustline state, asset statistics (`assets()`), liquidity pools
(`liquidityPools()`), and path-finding (`strictSendPaths`) are all first-class in Horizon. Soroban RPC
is for contracts, which this course doesn't use. (Contrast the album, which is RPC-first for Soroban.)

## D5 — Scenario: a community mint issues a BRL-pegged stablecoin `cBRL`
**Decision:** The narrative is a *casa da moeda comunitária* issuing a fictional testnet stablecoin
`cBRL`, later paired with a US-dollar asset in a native pool.
**Why:** A stablecoin is the canonical reason to *want* issuer control (compliance, freeze, clawback)
and the canonical thing to make liquid against USD — it unifies all three classes under the through-line
question. **`cBRL` is explicitly fictional and testnet-only; it is not a real financial product.**

## D6 — Separate issuer, distributor, and user accounts
**Decision:** Three keystore roles: **issuer** (authority), **distributor** (circulating supply),
**user** (holder).
**Why:** The canonical issuance best practice. It makes "who controls" literal (issuer = authority,
distributor = float, user = consent) and makes *lock-the-issuer* meaningful — a locked issuer with a
separate distributor still has a circulating supply, but no way to mint more.

## D7 — Self-issued mock `USDx`, not real Circle USDC
**Decision:** The Class-3 pool pairs `cBRL` against our own second testnet asset `USDx`, not Circle's
real testnet USDC.
**Why:** A USD asset we control makes the pool/swap demos fully reproducible and self-funding — we can
mint both sides on demand. Real testnet USDC depends on an external faucet and has flags/trustline
states outside our control, which would make "reproduce this" flaky.
**Trade-off:** Less "real". Mitigation: the docs point at Circle's real USDC issuer and how to repoint
`asset.config.ts` to it. For the demo, `USDx` is issued by the same casa-da-moeda `issuer` account;
conceptually a real USDx would be a *different* issuer (which is itself the Class-1 lesson that identity
is `CODE:ISSUER`, not the code).

## D8 — Friendbot auto-funding + a single `submit(tx)` indirection
**Decision:** All account creation funds via friendbot; all submission goes through one `submit(tx)`
helper (`src/lib/horizon.ts`).
**Why:** The single submission seam means the *submitter* (fee-bump, a relay, a different network) can
be swapped later without touching any operation or script — the album's `submit()` pattern, applied to
classic assets.

## D9 — "Reproduce this" runs as live-testnet integration scripts, not local unit tests
**Decision:** The acceptance checks are real testnet runs. CI runs only typecheck + format; the
reproduce scripts run on demand (or nightly), retry-wrapped for testnet flakiness.
**Why:** Unlike Soroban (which ships an in-process `Env` simulator), there is no bundled local simulator
for classic Stellar — a faithful demo *is* a real testnet run. A deterministic CI path via a Docker
`stellar` quickstart is possible but heavy; deferred.

## D10 — `asset.config.ts` + `asset.artifacts.json` (issuance as versioned data)
**Decision:** Describe the asset (code, account roles, supply, flags, pool params) as data in
`asset.config.ts`; a resolver (`scripts/issue.ts`) applies it in the correct order. The generated
`asset.artifacts.json` records account pubkeys, the canonical `CODE:ISSUER`, the pool id, and run
history.
**Why:** The direct analogue of the album's `caatinga.config.ts` + `caatinga.artifacts.json` — deploy
(here, *issue*) becomes reproducible, versioned configuration instead of an imperative shell script.

## D11 — Set all issuer flags *before* any distribution
**Decision:** `scripts/issue.ts` sets the issuer's control flags before it makes the first payment.
**Why:** This is load-bearing and grounds the Class-2 real bug: **clawback is not retroactive** — it
only binds trustlines opened *after* `AUTH_CLAWBACK_ENABLED` is set. Distribute first and you can never
claw those tokens back. "Authority must be encoded at the right time" is the through-line made
operational.

## D12 — Cumulative class branches + control-milestone tags
**Decision:** Ship cumulative branches — `class-1-emissao-trustlines` → `class-2-controle-stablecoin` →
`class-3-liquidez-amm`, each branching from the previous. Tags mark the point on the control spectrum
reached: `v0.1-consentimento`, `v0.2-controle`, `v0.3-mercado`. `main` integrates everything.
**Why:** Branch names say *which mechanisms* ship; tags say *which point on the spectrum* is reached. A
student can check out any class branch and get a runnable project up to that lesson (mirrors album D10).

## D13 — Three-part Definition of Done per class
**Decision:** A class is done only when (1) `npm run typecheck` + `npm run lint` are green, (2) its
`npm run reproduce:class-N` runs end-to-end on a clean checkout via one documented command, and (3) the
relevant `/docs`, curriculum trio, and this decision log are updated.
**Why:** Ties done-ness to the runnable class demo, so the build stays aligned with the course (album D11).

## D14 — Teach ≥1 real bug + ≥1 honest limit per class
**Decision:** Every class turns one real failure and one honest limitation into course content.
**Why:** The signature of the sibling course, and the most memorable teaching. Specifically:
- **Class 1** — bug: `op_no_trust` (paying before the trustline exists); limit: a naive asset has
  unbounded supply and no on-chain backing.
- **Class 2** — bug: clawback is not retroactive (flag ordering, D11); limit: locking the issuer is
  irreversible, and a flagged stablecoin is not censorship-resistant.
- **Class 3** — bug: the first deposit sets the price, and `minPrice`/`maxPrice` bounds reject deposits
  outside the band (plus the canonical-asset-ordering gotcha); limit: the native AMM is
  constant-product-only, so a pegged pair suffers avoidable slippage / impermanent-loss risk.

## D15 — Frontend v1 is holder-facing; issuer control ops stay in scripts
**Decision:** The React frontend does connect → trustline → pool → swap (holder actions). The dangerous
issuer ops (authorize / freeze / clawback / lock) are demonstrated from `scripts/`; an in-UI
`IssuerConsole` is optional.
**Why:** Issuer ops require the *connected wallet to be the issuer*, which clashes with a per-user
holder model and puts irreversible/destructive buttons in a browser. Keeping them in scripts keeps the
frontend safe and the authority model clear. The frontend reuses the album's `wallet.ts`, `network.ts`,
`friendbot.ts`, and the `store.tsx` `run`/`sendThen`/`friendlyError` resilience helpers.

---

## Open questions

- **CI depth for reproduce scripts (D9):** on-demand/nightly only, or a deterministic Docker `stellar`
  quickstart in CI? Currently on-demand.
- **Key management posture:** a gitignored keystore file (current) vs. per-run ephemeral keys vs. env
  vars. Even on testnet this is the security example the repo sets.
- **SEP-8 (regulated assets):** kept conceptual (the "maximal point on the control axis"). A live
  approval server is a second system and out of scope for a 90-minute class; an optional stub endpoint
  could live in an appendix.
