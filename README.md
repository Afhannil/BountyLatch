# BountyLatch

**Autonomous Open Source PR and Bug Bounty Escrow Protocol on Primus zkTLS and Base**

Live Production App: https://bountylatch.vercel.app
Source Repository: https://github.com/Afhannil/BountyLatch
Registered Primus Application ID: `0x3cef17fd2f7a056648a3510dd463c50d79204862`

## Overview

BountyLatch enables open source projects, DAOs, and security teams to lock escrowed USDC or USDT rewards against GitHub pull requests, GitLab merge requests, HackerOne bug reports, Linear milestones, and Bugcrowd submissions. When a deliverable merges or resolves, contributors prove the live HTTPS status directly in Chrome via Primus zkTLS, burn an immutable artifact nullifier, and claim escrowed payouts on Base immediately without manual finance reviews or invoices.

## Protocol Architecture

1. **Escrow Funding and Artifact Hashing:** Sponsors fund bounties through `POST /api/bounties` targeting a specific repository slug and PR or ticket reference. Both identifiers are hashed with `keccak256(solidityPacked)` into canonical `repoHash` and `artifactHash` commitments.
2. **Serverless Safe Primus Request Signing:** `POST /api/primus/sign` delegates request signing to `src/lib/primusServer.ts` using pure `ethers` v6 with 32 byte private key normalization, matching `@primuslabs/zktls-js-sdk` output bit for bit while keeping `PRIMUS_APP_SECRET` isolated inside encrypted server environment variables.
3. **Multi Gate Merge and Resolution Verification:** `POST /api/bounties/[id]/claim` enforces open escrow state (`409`), contributor wallet binding (`403`), sponsor self claim blocking (`403`), 15 minute attestation freshness (`422`), canonical Primus attestor ECDSA recovery (`422` on forgery), required state matching (`422` for `OPEN` or `DRAFT`), and artifact nullifier uniqueness (`409 NULLIFIER_USED`).
4. **Public Audit Ledger and CSV Export:** `GET /api/payouts` publishes all settled bounties, burned artifact nullifiers, and HMAC SHA256 signed payout receipts in JSON or CSV format.
5. **Non Custodial Base Smart Contract:** `contracts/BountyLatchVault.sol` imports `@primuslabs/zktls-contracts/src/IPrimusZKTLS.sol` directly for Base Sepolia (`0x1Ad7fD53206fDc3979C672C0466A1c48AF47B431`) and Base Mainnet (`0xCE7cefB3B5A7eB44B59F60327A53c9Ce53B0afdE`) with triple live `ethers` v6 calldata encoders on `/vault`.

## Routes

1. `/` Bounty Desk with Instant Bounty Payout Estimator, platform directory, live escrow board, and FAQ.
2. `/login` Contributor and sponsor wallet access supporting MetaMask, Rabby, OKX, Coinbase, EIP6963 discovery, EVM address, and email.
3. `/bounties` Searchable live bounty board filtered by platform and escrow status.
4. `/fund` Sponsor Escrow Studio with real time automated release ticket preview.
5. `/bounties/[id]` Merge and Claim Room with 4 stage stepper, live Primus zkTLS prover, simulation tester, and escrow audit trail.
6. `/payouts` Public payout ledger displaying burned artifact nullifiers, receipt inspector modal, and CSV or JSON export.
7. `/vault` Base verifiers, triple live `ethers` v6 ABI calldata encoders, and complete `BountyLatchVault.sol` source.

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `PRIMUS_APP_ID`, `NEXT_PUBLIC_PRIMUS_APP_ID`, and `PRIMUS_APP_SECRET` inside `.env.local` to run live Primus zkTLS browser attestations.
