# Zivra — AI Merchant Studio & Storefront

> **Pay-to-Generate Retail Content with USDC on Arc**

This iis a full-stack AI-powered merchant studio for retail commerce. It enables merchants to upload product images and generate professional model photos and videos using AI, with mock blockchain payment verification for hackathon demonstration.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [End-to-End Flow](#end-to-end-flow)
- [Circle Products Used](#circle-products-used)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Endpoints](#api-endpoints)
- [Circle Product Feedback](#circle-product-feedback)
- [Hackathon Submission Checklist](#hackathon-submission-checklist)

---

## Overview

### The Problem

1. **Expensive & slow content creation** — Professional product visuals (images + video) require studios, photographers, and post-production
2. **Disconnected workflows** — AI generation tools are separate from payment and publishing systems
3. **No verifiable proof** — Merchants have no on-chain proof they paid for their content
4. **Expiring assets** — AI providers return temporary URLs that expire within hours

### Our Solution

ARC combines **payment verification**, **AI generation**, and **durable storage** into a single flow:

```
Upload → Pay (USDC on Arc) → Verify (Arc RPC) → Generate (AI) → Persist (Supabase) → Publish (Storefront)
```

Every generation job is linked to a **verifiable Arc transaction hash** that can be checked on the [Arc Block Explorer](https://testnet.arcscan.app).

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND APPS                                  │
├─────────────────────────────────┬───────────────────────────────────────────┤
│       Merchant Studio           │              Storefront                   │
│   (apps/merchant-studio/)       │         (apps/storefront/)                │
│                                 │                                           │
│  • Job creation wizard          │  • Browse published products              │
│  • Payment flow (Circle)        │  • Video hover previews                   │
│  • Live job tracking + logs     │  • Product detail pages                   │
│  • Product management           │  • Cart + checkout UI                     │
│  • Web3 Lab (testing tools)     │                                           │
└─────────────────────────────────┴───────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              BACKEND API                                    │
│                          (services/api/)                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  Routes:                                                                    │
│  • /api/jobs         → Create jobs, list, get status, logs                  │
│  • /api/products     → List, get, patch products                            │
│  • /api/orders       → Create orders (checkout)                             │
│  • /api/web3-lab     → Arc RPC, Circle Wallets, test payer, x402 demo       │
│                                                                             │
│  Services:                                                                  │
│  • PaymentService    → Verify Arc txHash (receipt + ERC-20 logs)            │
│  • GenerationService → AI prompts → images → video pipeline                 │
│  • ReceiptService    → Generate payment receipts                            │
│  • CircleWalletsService → User + developer wallet operations                │
│  • ArcRpcService     → Arc testnet JSON-RPC calls                           │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
        ┌───────────────────┐ ┌───────────────┐ ┌───────────────────┐
        │   Supabase        │ │  Arc Testnet  │ │   AI Providers    │
        │   Postgres +      │ │  (Circle)     │ │   (Replicate)     │
        │   Storage         │ │               │ │                   │
        ├───────────────────┤ ├───────────────┤ ├───────────────────┤
        │ Tables:           │ │ • USDC txs    │ │ • Nano Banana     │
        │ • products        │ │ • txHash      │ │   (images)        │
        │ • jobs            │ │ • Gas in USDC │ │ • Veo 3.1-fast    │
        │ • job_logs        │ │               │ │   (video)         │
        │                   │ │               │ │ • OpenAI GPT      │
        │ Buckets:          │ │               │ │   (prompts)       │
        │ • uploads         │ │               │ │                   │
        │ • generated       │ │               │ │                   │
        └───────────────────┘ └───────────────┘ └───────────────────┘
```

---

## End-to-End Flow

### Step 1: Merchant Input
Merchant opens **Merchant Studio** (`/create`) and:
- Uploads reference images (front/back product photos)
- Selects category (Woman / Man / Kids)
- Chooses size variants (S, M, L, XL)
- Sets product name and price

### Step 2: Payment Quote (x402-style)
The API calculates cost:
- **Base cost:** 0.05 USDC
- **Per extra variant:** +0.01 USDC

If no payment signature is provided, the API returns **HTTP 402** with a `PAYMENT-REQUIRED` header containing recipient address, amount, and chain info.

### Step 3: Execute Payment
Two payment modes are supported:

| Mode | Description | Use Case |
|------|-------------|----------|
| **Test Account** | Sponsored payment via developer-controlled Circle wallet | Quick demos without user wallet setup |
| **Web3 Wallet** | User executes transfer challenge via Circle user-controlled wallet | Real user-initiated payments |

Both modes produce a real **Arc testnet transaction hash**.

### Step 4: Verify Payment On-Chain
The backend verifies the txHash via **Arc JSON-RPC**:
1. Fetch transaction receipt (`eth_getTransactionReceipt`)
2. Check `status === 0x1` (success)
3. Parse ERC-20 Transfer logs to confirm:
   - Recipient matches merchant pay-to address
   - Amount ≥ required USDC (6 decimals)

### Step 5: Generate AI Content
Once payment is verified:
1. **Prompt Builder** — OpenAI GPT generates structured prompts for the product
2. **Image Generation** — Replicate Nano Banana Pro creates 4 product images (9:16 portrait)
3. **Video Generation** — Replicate Veo 3.1-fast creates a 6-second looping video
4. **Progress Streaming** — Live logs streamed to frontend via polling

### Step 6: Persist Assets
Generated assets are re-uploaded to **Supabase Storage** to create permanent URLs:
- `uploads/` bucket — Original merchant reference images
- `generated/` bucket — Final AI-generated images + video

This prevents expiring provider URLs (e.g., Replicate delivery links).

### Step 7: Auto-Publish to Storefront
Once assets are ready:
- Product record updated with final image/video URLs
- `published: true` flag set automatically
- Product appears on **Storefront** (`/`) for consumers
- Video plays on hover, images shown on product detail page

---

## Circle Products Used

| Product | Usage in ARC |
|---------|--------------|
| **Arc (testnet)** | Settlement layer — all USDC payments verified on-chain |
| **USDC** | Payment token for generation jobs (0.05+ USDC per job) |
| **Circle Wallets (User-Controlled)** | Transfer challenges for real user payments |
| **Circle Wallets (Developer-Controlled)** | Sponsored "test payer" for frictionless demos |

### Why We Chose These Products

- **Arc + USDC** gives a single settlement layer with stable, predictable pricing
- **Circle Wallets** enables both secure user-initiated payments (via challenges) and a repeatable demo mode (via sponsored developer wallet) — without building wallet infrastructure ourselves
- **On-chain verification** creates an auditable payment trail linked to each generation job

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS (brutalist theme), Framer Motion |
| **Backend** | Node.js, Express, TypeScript |
| **Database** | Supabase Postgres |
| **Storage** | Supabase Storage (uploads + generated buckets) |
| **Blockchain** | Arc testnet (EVM-compatible L1) |
| **Payments** | USDC, Circle Wallets API, Arc JSON-RPC |
| **AI Generation** | OpenAI GPT (prompts), Replicate (images + video) |
| **AI Models** | google/nano-banana-pro (images), google/veo-3.1-fast (video) |

---

## Project Structure

```
lablab-arc/
├── apps/
│   ├── merchant-studio/          # Merchant-facing Next.js app
│   │   ├── app/
│   │   │   ├── create/           # Job creation wizard
│   │   │   ├── jobs/             # Job list + detail pages
│   │   │   ├── products/         # Product management
│   │   │   ├── billing/          # Wallet + balance UI
│   │   │   ├── web-lab/          # Testing tools (AI + Web3)
│   │   │   ├── about/            # Project documentation
│   │   │   └── components/       # Shared UI components
│   │   └── ...
│   │
│   └── storefront/               # Consumer-facing Next.js app
│       ├── app/
│       │   ├── products/[id]/    # Product detail page
│       │   ├── category/[slug]/  # Category browsing
│       │   ├── checkout/         # Checkout flow
│       │   ├── search/           # Product search
│       │   └── components/       # Cart, CartContext
│       └── ...
│
├── services/
│   └── api/                      # Express backend
│       ├── src/
│       │   ├── controllers/      # Route handlers
│       │   ├── services/         # Business logic
│       │   │   ├── paymentService.ts
│       │   │   ├── generationService.ts
│       │   │   ├── circleWalletsService.ts
│       │   │   ├── arcRpcService.ts
│       │   │   ├── supabaseStorageService.ts
│       │   │   ├── jobsRepo.ts
│       │   │   └── productsRepo.ts
│       │   ├── routes/           # Express routes
│       │   ├── ai/               # AI prompt + generation
│       │   └── store/            # In-memory fallbacks
│       └── scripts/              # Setup scripts
│
└── README.md                     # This file
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase project (Postgres + Storage)
- Circle Developer Console account
- Replicate API token (optional, for real AI generation)

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/lablab-arc.git
cd lablab-arc

# Install dependencies for all packages
cd services/api && npm install && cd ../..
cd apps/merchant-studio && npm install && cd ../..
cd apps/storefront && npm install && cd ../..
```

### Build (Production)

> **Important:** Do not use `npm run dev` in this repo.

```bash
# Build API
cd services/api
npm run build

# Build Merchant Studio
cd apps/merchant-studio
npm run build

# Build Storefront
cd apps/storefront
npm run build
```

### Run

```bash
# Start API (port 3002)
cd services/api
npm start

# Start Merchant Studio (port 3000)
cd apps/merchant-studio
npm start

# Start Storefront (port 3001)
cd apps/storefront
npm start
```

---

## Environment Variables

### API (`services/api/.env`)

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Circle
CIRCLE_API_KEY=your-circle-api-key
CIRCLE_BASE_URL=https://api.circle.com
CIRCLE_ENTITY_SECRET=your-64-char-hex-entity-secret

# Arc
ARC_RPC_URL=https://rpc.testnet.arc.network
ARC_EXPLORER_BASE=https://testnet.arcscan.app

# Payment recipient (merchant address on Arc testnet)
WEB3LAB_X402_PAYTO=0xYourMerchantAddress
MERCHANT_PAYTO=0xYourMerchantAddress

# Test payer (developer-controlled wallet for demos)
TEST_PAYER_WALLET_ID=your-wallet-id
TEST_PAYER_WALLET_SET_ID=your-wallet-set-id
TEST_PAYER_WALLET_ADDRESS=0xTestPayerAddress
TEST_PAYER_BLOCKCHAIN=ARC-TESTNET

# AI (optional - defaults to dummy mode)
REPLICATE_API_TOKEN=your-replicate-token
OPENAI_API_KEY=your-openai-key
DUMMY_GENERATION=1  # Set to 0 for real AI generation
```

### Merchant Studio (`apps/merchant-studio/.env`)

```env
NEXT_PUBLIC_API_URL=https://your-api-url.com
NEXT_PUBLIC_CIRCLE_APP_ID=your-circle-app-id
NEXT_PUBLIC_GOOGLE_AUTH_CLIENT_ID=your-google-client-id
```

### Storefront (`apps/storefront/.env`)

```env
NEXT_PUBLIC_API_URL=https://your-api-url.com
```

---

## API Endpoints

### Jobs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/jobs/quote` | Get payment quote (returns 402 + payment info) |
| `POST` | `/api/jobs` | Create job (requires `PAYMENT-SIGNATURE` header) |
| `GET` | `/api/jobs` | List all jobs |
| `GET` | `/api/jobs/:id` | Get job by ID |
| `GET` | `/api/jobs/:id/logs` | Get job execution logs |

### Products

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/products` | List products (supports `?published=true`) |
| `GET` | `/api/products/:id` | Get product by ID |
| `PATCH` | `/api/products/:id` | Update product (category, published, price) |
| `POST` | `/api/products` | Create product |

### Web3 Lab

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/web3-lab/arc/health` | Check Arc RPC connectivity |
| `GET` | `/api/web3-lab/arc/tx/:txHash` | Verify transaction on Arc |
| `GET` | `/api/web3-lab/circle/wallets` | List user wallets |
| `POST` | `/api/web3-lab/circle/user/initialize` | Initialize user (PIN setup) |
| `POST` | `/api/web3-lab/circle/wallets/create-challenge` | Create wallet challenge |
| `POST` | `/api/web3-lab/circle/transactions/transfer-challenge` | Create transfer challenge |
| `POST` | `/api/web3-lab/circle/faucet/drip` | Request testnet USDC |
| `GET` | `/api/web3-lab/test-payer/balance` | Get test payer USDC balance |
| `POST` | `/api/web3-lab/test-payer/pay` | Execute sponsored payment |
| `GET` | `/api/web3-lab/x402/config` | Get x402 paywall config |
| `GET` | `/api/web3-lab/x402/resource` | x402 demo endpoint |

---

## Circle Product Feedback

### Products Used
- **Arc (testnet)** — Settlement network for on-chain payment verification
- **USDC** — Payment token for generation jobs
- **Circle Wallets (User-Controlled)** — Transfer challenges for real payments
- **Circle Wallets (Developer-Controlled)** — Sponsored test payer for demos

### Why We Chose These Products
- Arc + USDC provides a single settlement layer with stable pricing
- Circle Wallets enables secure tx execution (challenges) and repeatable demo mode (sponsored wallet)

### What Worked Well
- Challenge-based transfers are clean for gating "payment → generation"
- Developer-controlled transfers enable repeatable demos with real on-chain txs
- Obtaining txHash and linking to explorer proof is straightforward

### What Could Be Improved
- Clearer `ARC` vs `ARC-TESTNET` naming/configuration across docs and APIs
- More guided/typed errors around initialization (PIN setup) and challenge flows
- Easier USDC token discovery (tokenId / symbol / decimals variations in balance responses)

### Recommendations
- Provide transaction lifecycle webhooks/events to avoid polling for txHash confirmation
- Add reference architectures for "pay → verify → fulfill" patterns with idempotency/retry guidance
- Include more copy-paste examples for on-chain USDC verification on Arc (ERC-20 log parsing, recipient/amount checks)

---

## Hackathon Submission Checklist

### Basic Information
- [x] Project Title: **ARC — AI Merchant Studio & Storefront**
- [x] Short Description (include Circle console email)
- [x] Long Description (include Circle Product Feedback section)
- [x] Technology & Category Tags

### Cover Image and Presentation
- [ ] Cover Image
- [ ] Video Presentation (must show transaction → Arc explorer verification)
- [ ] Slide Presentation

### App Hosting & Code Repository
- [ ] Public GitHub Repository
- [ ] Demo Application URL
- [ ] API Deployment URL

### Required Demo Content
- [ ] Show USDC payment executed via Circle
- [ ] Show txHash verification on Arc Block Explorer (testnet.arcscan.app)
- [ ] Show job creation → generation → product publish flow

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---
