# The Idea Behind Stellar Mint

*Why this repository exists, what it teaches, and how to contribute to it.*

---

## 1. The Idea

**Stellar Mint issues one asset and walks it across the entire spectrum of issuer control — so a
developer learns classic Stellar assets by building the whole lifecycle with their own hands.**

Most explanations of "tokens" reach for smart contracts immediately. But on Stellar, the deepest lesson
about assets lives in the **base protocol** — no contract required. An asset is a promise from an
*issuer*, held through a *trustline*, and governed by a handful of *flags*. Those primitives encode a
complete answer to one question:

> **Quem controla este ativo, e onde essa autoridade está codificada?**
> *(Who controls this asset, and where is that authority encoded?)*

Control is not a switch — it is a **spectrum**, from the holder's sovereignty to the issuer's authority,
with a third pole where control leaves accounts entirely and lives inside an automated market maker. This
repository makes that spectrum tangible. Instead of slides, a developer **issues a real (testnet) asset**
and moves it across the spectrum, one class at a time, inside a single coherent story: a *casa da moeda
comunitária* issuing a fictional BRL-pegged stablecoin, **`cBRL`**.

1. **Issue** `cBRL` from an issuer account; a holder **consents** with a trustline; distribute it.
2. **Govern** it: require authorization, freeze a holder, claw a balance back, then **lock the issuer**
   for a credibly fixed supply.
3. **Set it loose**: create a native liquidity pool `cBRL/USDx`, provide liquidity, and swap — where the
   price is no longer any account's decision.

Each step is a deliberate stop on the control spectrum. The stablecoin is the wrapper; the lesson is the
authority model underneath it.

---

## 2. Why Teach the Control Spectrum?

### The spectrum, as the project lays it out

| Point | Where it sits | What it teaches |
| --- | --- | --- |
| **Trustline** | Holder sovereignty | Nothing reaches you without your consent — a `changeTrust` on *your* account. |
| **Basic issued asset** | The bare promise | `CODE:ISSUER` identity; unbounded supply; backing is pure off-chain trust. |
| **Auth flags / freeze** | Issuer authority | `AUTH_REQUIRED`/`AUTH_REVOCABLE` — the issuer gates and freezes trustlines. |
| **Clawback** | Issuer authority (max) | The issuer seizes a balance — but only from trustlines opened *after* the flag. |
| **Locked issuer** | Renunciation | `masterWeight: 0` — the issuer gives away its own power, irreversibly. |
| **AMM / pool** | Control ceded to code | Price is a formula `x·y=k`, controlled by no account. |

### Why a *stablecoin* is the right teaching device

The single most important moment in the course is **locking the issuer**. Before that, `cBRL` is a
promise you can inflate at will — you hold total authority. The instant you set `masterWeight: 0`, you can
never mint again; the supply becomes credibly fixed and *you have given your own power away*. You cannot
feel that trade-off with a token in the abstract — you need to have held the authority (Class 2), and you
need a market for the now-fixed asset to trade in (Class 3). A stablecoin is the one asset where every
control lever has an obvious, real-world reason to exist.

### Why it's built incrementally

The project is a **3-class curriculum**, each anchored on one region of the spectrum, each ending in a
runnable **"reproduce this"** check. Each class runs on its own:

- **Class 1 — Emissão & Trustlines** → *the left of the axis.* An asset is a promise; a trustline is
  consent. The first failure appears immediately: pay before the trustline exists and the whole
  transaction fails (`op_no_trust`).
- **Class 2 — Controle & Stablecoins** → *the right of the axis, and its renunciation.* The star class:
  every flag, freeze, and clawback, ending in the irreversible lock. Here you meet the sharpest bug —
  **clawback is not retroactive** — and the sharpest limit — **you can never unlock**.
- **Class 3 — Liquidez & AMM** → *off the axis.* Control leaves accounts and becomes a formula. Provide
  liquidity, swap with a path payment, and learn why the first deposit sets the price.

The through-line of every class is one question: **"Quem controla este ativo, e onde essa autoridade está
codificada?"**

### The deeper lesson: authority is encoded at a *time* and a *place*

Underneath the story is a second lesson every asset issuer must internalize — **control has an ordering**.
Clawback only binds trustlines opened after the flag is set. Flags must be configured *before*
distribution. Locking the issuer is a one-way door. The #1 mistake is encoding authority too late (or
throwing it away too early). That is why `scripts/issue.ts` enforces *flags before distribution* (D11):
the seam between "what you can still change" and "what you've already committed" is where asset issuers
get burned.

---

## 3. How to Work in This Open-Source Repository

This project is open source (Apache-2.0) and built to be extended.

### Get oriented first

Read these, in order, before touching code:

1. [`README.md`](./README.md) — the elevator pitch and the class loop.
2. [`docs/control-spectrum.md`](./docs/control-spectrum.md) — the conceptual spine. Everything maps back.
3. [`docs/architecture.md`](./docs/architecture.md) — the accounts, the asset, and the authority map.
4. [`docs/decisions.md`](./docs/decisions.md) — an ADR-style log of *why* each choice was made. Read it
   before proposing a change, so you don't re-litigate a settled decision.
5. [`docs/curriculum/`](./docs/curriculum/) — how each class teaches its region of the spectrum.

### The project layout

```
stellar-mint/
├── src/
│   ├── lib/            # service layer (network, horizon, keys, friendbot, asset, tx, config, artifacts)
│   └── operations/     # unsigned op builders: trustline, issue, flags, clawback, amm, swap
├── scripts/            # bootstrap, issue, and reproduce/class-{1,2,3}.ts ("reproduce this")
├── asset.config.ts     # declarative issuance (issuance as versioned data)
├── frontend/           # Vite + React + TS + Tailwind (holder-facing dApp)
└── docs/               # control spectrum, architecture, decisions, curriculum, glossary
```

### Run the local gate before you push

The `Makefile` mirrors CI:

```bash
make gate          # typecheck + prettier check (what CI runs)
make bootstrap     # create + friendbot-fund the testnet accounts
make issue         # issue + distribute cBRL from asset.config.ts
```

Each class has its own end-to-end check (live testnet):

```bash
npm run reproduce:class-1   # issue + trustline + payment; assert op_no_trust
npm run reproduce:class-2   # flags + authorize + freeze + clawback + lock
npm run reproduce:class-3   # pool deposit + strict-send swap + withdraw
```

### The contribution workflow

1. **Find where your change lives on the spectrum.** Every feature should answer "who controls this, and
   where is that encoded?" If it can't, it may not belong here.
2. **Follow the authority ordering.** Any issuer control must respect the *flags-before-distribution*
   rule (D11); irreversible ops (lock-the-issuer) must be loudly marked.
3. **Branch from `main`** with a descriptive name; keep commits small and conventional
   (`feat(scope): …`, `fix(scope): …`, `docs: …`).
4. **Write the reproduce step first.** A class's `reproduce:class-N` *is* its demo (D13); don't defer it.
5. **Keep it testnet-only.** Never introduce a mainnet code path; the `assertTestnet` guard stays.
6. **Update the docs and the class that teaches it.** In a teaching repo, the explanation *is* part of
   the deliverable — update the curriculum, the decision log, and the "reproduce this".
7. **Run `make gate` before opening a PR.**

### What makes a *good* contribution here

Because this is a teaching project, **clarity is a feature.** A contribution that adds cleverness but
obscures the authority model is a net loss. A contribution that makes the spectrum, the flag ordering, or
a "reproduce this" check *easier to understand* is exactly what the project wants.

---

## 4. In One Sentence

Stellar Mint turns an abstract idea — that control over an asset is a spectrum, not a switch — into one
issued stablecoin you can freeze, claw back, lock, and trade, so developers learn classic Stellar assets
the only way that really sticks: by issuing one themselves.
