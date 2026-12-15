<div align="center">

<img src="public/brand/ovron-mark.png" alt="Ovron" width="96" />

# Ovron

**Post-quantum authority for the wallets and contracts that matter.**
Scan any address for free. Seal and anchor your post-quantum key on mainnet in one signature.

[![X](https://img.shields.io/badge/X-@Ovron__fun-000000?logo=x&logoColor=white)](https://x.com/Ovron_fun)
[![GitHub](https://img.shields.io/badge/GitHub-ovronfun%2FOvron-181717?logo=github)](https://github.com/ovronfun/Ovron)
![License](https://img.shields.io/badge/license-MIT-blue)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)

</div>

---

## Table of contents

- [What is Ovron?](#what-is-ovron)
- [Why it matters](#why-it-matters)
- [Features](#features)
- [Supported networks](#supported-networks)
- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [Scripts](#scripts)
- [Environment variables](#environment-variables)
- [Project structure](#project-structure)
- [Security model and limits](#security-model-and-limits)
- [Tech stack](#tech-stack)
- [Community](#community)
- [License](#license)

## What is Ovron?

Ovron is a multi-chain **post-quantum authority layer** for Ethereum, EVM L2 networks, Solana and Cosmos Hub.

It reads public mainnet RPCs to find addresses and smart-contract authority graphs whose ECDSA / Ed25519 keys are already exposed on-chain, without ever moving funds or asking for token approvals. Then, entirely inside your browser, it creates a NIST **FIPS 204 ML-DSA-65** keypair and anchors a cryptographic commitment that links your wallet address to your post-quantum public key.

## Why it matters

Today's wallets rely on elliptic-curve signatures. A sufficiently powerful quantum computer (the "Q-Day" scenario) could derive private keys from any public key that has been revealed on-chain. Ovron lets you:

1. **See** which of your addresses already expose a public key.
2. **Prepare** by generating a quantum-resistant key you control.
3. **Prove** on-chain, today, that this post-quantum key is bound to your address.

## Features

| Module        | What it does                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------- |
| **Scanner**   | Free, read-only check of any address for exposed ECDSA/Ed25519 public keys on supported chains.   |
| **Vault**     | Generates an ML-DSA-65 keypair in a Web Worker and exports a passphrase-encrypted keyfile.        |
| **Anchor**    | Signs and broadcasts a commitment tying your wallet address to your post-quantum public key.      |
| **Inspector** | Walks smart-contract authority graphs (owners, admins, proxies) to surface quantum-exposed roles. |

Also included: multi-wallet connect (MetaMask, Phantom, Solflare, Backpack, Keplr), on-chain receipt verification, and a 3D landing page built with Three.js.

## Supported networks

- **Ethereum** and EVM L2s: **Base**, **Arbitrum One**, **OP Mainnet**
- **Robinhood Chain** (optional, via env config)
- **Solana** mainnet
- **Cosmos Hub**

## How it works

```text
 Address ──► Scanner ──► exposed-key report
                              │
        Vault (Web Worker)    ▼
 ML-DSA-65 keypair ──► encrypted keyfile (PBKDF2 + AES-GCM)
                              │
                              ▼
 Anchor ──► commitment(wallet address, PQ public key) ──► on-chain tx
                              │
                              ▼
                     Receipt verification
```

1. **Scan**: paste an address; Ovron queries public RPCs and reports whether a public key is exposed.
2. **Seal**: generate an ML-DSA-65 keypair locally and download the encrypted keyfile.
3. **Anchor**: sign one transaction in your wallet that carries the commitment as data/memo.
4. **Verify**: Ovron re-reads the chain to confirm the receipt.

## Quick start

**Requirements:** Node.js 20+ and npm.

```bash
git clone https://github.com/ovronfun/Ovron.git
cd Ovron
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Then open the URL printed by Vite (usually http://localhost:5173).

## Scripts

| Command             | Description                                                       |
| ------------------- | ----------------------------------------------------------------- |
| `npm run dev`       | Start the Vite development server                                 |
| `npm run build`     | Typecheck and build the production bundle into `dist/`            |
| `npm run preview`   | Serve the built `dist/` bundle locally                            |
| `npm run test`      | Run the Vitest unit and route smoke suite                         |
| `npm run lint`      | Run ESLint (strict TypeScript, react-hooks, no-floating-promises) |
| `npm run typecheck` | Check TypeScript types (`tsc -b --noEmit`)                        |
| `npm run format`    | Format files with Prettier                                        |

## Environment variables

Missing optional variables disable only their corresponding network or fee route instead of crashing startup. **Never commit `.env`.**

| Variable                | Purpose                                          | Default / Notes                               |
| ----------------------- | ------------------------------------------------ | --------------------------------------------- |
| `VITE_SITE_URL`         | Canonical application origin                     | Optional (`https://ovron.app`)                |
| `VITE_ETH_RPC`          | Ethereum mainnet JSON-RPC endpoint               | Required to scan/anchor Ethereum              |
| `VITE_BASE_RPC`         | Base mainnet JSON-RPC endpoint                   | Required to scan/anchor Base                  |
| `VITE_ARB_RPC`          | Arbitrum One JSON-RPC endpoint                   | Required to scan/anchor Arbitrum              |
| `VITE_OP_RPC`           | OP Mainnet JSON-RPC endpoint                     | Required to scan/anchor Optimism              |
| `VITE_RH_RPC`           | Optional Robinhood Chain JSON-RPC endpoint       | Pair with `VITE_RH_EXPLORER`                  |
| `VITE_RH_EXPLORER`      | Optional Robinhood Chain block explorer base URL | Pair with `VITE_RH_RPC`                       |
| `VITE_SOLANA_RPC`       | Solana mainnet RPC endpoint                      | Falls back to public `mainnet-beta` RPC       |
| `VITE_COSMOS_RPC`       | Cosmos Hub Tendermint RPC endpoint               | Used for Keplr `MsgSend` broadcasts           |
| `VITE_COSMOS_REST`      | Cosmos Hub LCD/REST endpoint                     | Used for account/key scan and receipt checks  |
| `VITE_FEE_EVM_WEI`      | Internal EVM transaction parameter               | Optional override                             |
| `VITE_FEE_SOL_LAMPORTS` | Internal Solana transaction parameter            | Optional override                             |
| `VITE_FEE_COSMOS`       | Optional Cosmos Hub anchor target address        | When unset, Cosmos saves ADR-36 signed proofs |
| `VITE_FEE_COSMOS_UATOM` | Internal Cosmos transaction parameter            | Optional override                             |

## Project structure

```text
Ovron/
├── public/            Static assets: brand kit, wallet icons, _headers, _redirects
├── src/
│   ├── chain/         RPC clients, scanner, inspector, tx builders, receipt verification
│   ├── config/        Typed env parsing
│   ├── pq/            ML-DSA-65 worker, keyfile encryption, commitments, vault store
│   ├── wallet/        Wallet connect (EVM, Solana, Cosmos) and state
│   ├── routes/        App pages: Scan, Vault, Anchor, Inspect, legal pages
│   ├── sections/      Landing page sections (Nav, Hero, Modules, CTA/Footer)
│   ├── components/    Shared UI primitives
│   ├── scene/         Three.js hero scene
│   └── styles/        Global styles and design tokens
├── promo-video/       Remotion project for the promo video
├── vercel.json        Deployment config
└── vite.config.ts
```

## Security model and limits

- **Local cryptography only**: ML-DSA-65 keys and 32-byte seeds live inside an isolated Web Worker (`src/pq/worker.ts`) and are encrypted client-side with PBKDF2-SHA256 (600,000 iterations) and AES-GCM-256 (`src/pq/keyfile.ts`). Losing your keyfile and passphrase makes recovery impossible.
- **Direct wallet and RPC communication**: Ovron has no backend, user accounts, or hosted wallet relay. Scans and broadcasts connect directly to configured RPCs and browser-injected wallets (MetaMask via EIP-6963, Phantom/Solflare/Backpack via Wallet Standard, and Keplr).
- **Constrained transaction builders**: Anchor builders (`src/chain/txBuilders.ts`) permit only direct fee transfers plus commitment data/memo and exclude token approvals, permits, typed-data signing, or SPL close/transfer instructions (enforced via ESLint AST rules).
- **Read-only scanning**: the scanner never moves funds and never requests approvals.
- **No third-party audit yet**: Ovron has not undergone an independent security audit. Verify every prompt in your wallet and use at your own risk.

## Tech stack

React 18 · TypeScript · Vite · Three.js · Zustand · React Router · viem · @solana/web3.js · CosmJS · @noble/post-quantum · Vitest · Remotion (promo video)

## Community

- X: [@Ovron_fun](https://x.com/Ovron_fun)
- GitHub: [ovronfun/Ovron](https://github.com/ovronfun/Ovron)

## License

MIT
