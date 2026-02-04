'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Blocks,
  Coins,
  ExternalLink,
  FlaskConical,
  FolderCog,
  GitBranch,
  Lock,
  Receipt,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../components/ui';
import { cn } from '../../lib/cn';

function StatCard({
  title,
  value,
  tone = 'yellow',
}: {
  title: string;
  value: string;
  tone?: 'yellow' | 'pink' | 'white';
}) {
  const toneClass = tone === 'pink' ? 'bg-pink-100' : tone === 'white' ? 'bg-white' : 'bg-yellow-200';
  return (
    <div className={cn('border-[3px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] p-3', toneClass)}>
      <div className="text-[10px] font-black uppercase tracking-widest text-black/60">{title}</div>
      <div className="mt-1 text-lg font-black text-black">{value}</div>
    </div>
  );
}

export function AboutContent({
  embedded = false,
  showInternalNotes = false,
}: {
  embedded?: boolean;
  showInternalNotes?: boolean;
}) {
  const tech = useMemo(
    () => [
      { k: 'Frontend', v: 'Next.js (App Router) + React + TypeScript' },
      { k: 'UI', v: 'Tailwind CSS brutalist theme + Framer Motion animations + Lucide icons' },
      { k: 'Backend', v: 'Node.js + Express + TypeScript (services/api)' },
      { k: 'Payments', v: 'Circle Wallets + Arc + USDC (testnet)' },
      { k: 'Persistence', v: 'Supabase Postgres + Supabase Storage' },
    ],
    []
  );

  return (
    <div className={cn('space-y-4 md:space-y-5', embedded ? 'md:space-y-4' : '')}>
      {/* Header */}
      <div className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
        <div className="bg-yellow-300 border-b-[3px] border-black p-4">
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className={cn('font-black text-black tracking-tight', embedded ? 'text-2xl' : 'text-3xl')}>ABOUT</h1>
              <p className="mt-1 text-sm text-gray-700 font-medium">
                This hackathon project implements an end-to-end Arc + USDC flow inside a “Merchant Studio”: create a generation job, execute/verify a real
                on-chain payment, and track receipts and job status.
              </p>
            </div>

            {!embedded && (
              <div className="flex items-center gap-2">
                <Link href="/create">
                  <Button>
                    New Generation <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/web-lab">
                  <Button variant="secondary">
                    Testing <FlaskConical className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard title="Network" value="Arc Testnet" />
            <StatCard title="Payment Token" value="USDC" tone="pink" />
            <StatCard title="Style" value="Brutalist UI" tone="white" />
          </div>
        </div>
      </div>

      {/* What we built + Achievements */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
          <div className="bg-yellow-300 border-b-[3px] border-black p-4">
            <div className="flex items-center gap-2">
              <Rocket className="h-5 w-5" />
              <h2 className="text-lg font-black uppercase">What we built (Merchant Studio)</h2>
            </div>
          </div>
          <div className="p-4 space-y-3">
            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">1) Create a job</div>
              <div className="mt-1 text-sm font-bold text-black/80">
                A two-step flow on <span className="font-black text-black">/create</span>: upload product images + configure variants, then run a
                timeline-based “Pay & Generate” experience.
              </div>
            </div>

            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">2) End-to-end USDC payment</div>
              <div className="mt-1 text-sm font-bold text-black/80">
                We execute a real on-chain Arc testnet payment and capture the <span className="font-black text-black">tx hash</span>, then verify it and
                attach it as a receipt to the job.
              </div>
            </div>

            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">3) Track + review</div>
              <div className="mt-1 text-sm font-bold text-black/80">
                Dedicated pages for <span className="font-black text-black">Jobs</span>, <span className="font-black text-black">Job Details</span>,
                <span className="font-black text-black"> Products</span>, and <span className="font-black text-black">Billing & Wallet</span> with
                consistent brutalist UX.
              </div>
            </div>

            <div className="border-2 border-black bg-yellow-50 p-3">
              <div className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4" />
                <div className="text-xs font-black uppercase tracking-widest text-black/60">Achievement</div>
              </div>
              <div className="mt-1 text-sm font-bold text-black/80">
                The app now supports a hackathon-ready demo: “start a job → produce a real Arc tx → show/verify tx in explorer → show receipts inside the
                product workflow”.
              </div>
            </div>
          </div>
        </div>

        <div className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
          <div className="bg-yellow-300 border-b-[3px] border-black p-4">
            <div className="flex items-center gap-2">
              <Blocks className="h-5 w-5" />
              <h2 className="text-lg font-black uppercase">Core technologies used</h2>
            </div>
          </div>
          <div className="p-4 space-y-3">
            <div className="border-2 border-black bg-white p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">Stack</div>
              <div className="mt-2 space-y-2">
                {tech.map((t) => (
                  <div key={t.k} className="flex items-start justify-between gap-3">
                    <div className="text-xs font-black uppercase tracking-widest text-black/60">{t.k}</div>
                    <div className="text-sm font-bold text-black/80 text-right">{t.v}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4" />
                <div className="text-xs font-black uppercase tracking-widest text-black/60">Arc + USDC</div>
              </div>
              <div className="mt-1 text-sm font-bold text-black/80">
                All settlement happens on <span className="font-black text-black">Arc</span>, and payments are in <span className="font-black text-black">USDC</span>. Tx hashes are shown in-app with explorer links.
              </div>
            </div>

            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                <div className="text-xs font-black uppercase tracking-widest text-black/60">Circle Wallets</div>
              </div>
              <div className="mt-1 text-sm font-bold text-black/80">
                Used for both a <span className="font-black text-black">developer-controlled test payer</span> (sponsored payments) and <span className="font-black text-black">web3 wallet flows</span> via transfer challenges.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment flow (detailed, only what exists) */}
      <div className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
        <div className="bg-yellow-300 border-b-[3px] border-black p-4">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            <h2 className="text-lg font-black uppercase">What we achieved (payments + verification)</h2>
          </div>
        </div>
        <div className="p-4 space-y-3">
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">Test payer flow (sponsored)</div>
              <ul className="mt-2 space-y-1 text-sm font-bold text-black/80">
                <li>- A dedicated “test payer” wallet is created and funded on Arc testnet.</li>
                <li>- Merchant Studio calls the API to request a sponsored USDC transfer.</li>
                <li>- API returns a real <span className="font-black text-black">txHash</span>.</li>
                <li>- Merchant Studio shows that hash with an explorer link and stores it with the job receipt.</li>
              </ul>
            </div>

            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">Web3 flow (user executes transfer)</div>
              <ul className="mt-2 space-y-1 text-sm font-bold text-black/80">
                <li>- API creates a Circle transfer challenge for a wallet.</li>
                <li>- Merchant Studio renders an embedded challenge executor.</li>
                <li>- After execution, we capture the tx hash and wait for Arc confirmation.</li>
                <li>- Only after confirmation do we create the job on the backend.</li>
              </ul>
            </div>
          </div>

          <div className="border-2 border-black bg-white p-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4" />
              <div className="text-xs font-black uppercase tracking-widest text-black/60">Verification</div>
            </div>
            <div className="mt-2 text-sm font-bold text-black/80">
              The backend verifies payments using on-chain receipts/logs (ERC-20 transfers for USDC) and records the tx hash alongside job data so the payment can be demonstrated on the Arc explorer (a hackathon requirement).
            </div>
          </div>
        </div>
      </div>

      {/* Data + tooling */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
          <div className="bg-yellow-300 border-b-[3px] border-black p-4">
            <div className="flex items-center gap-2">
              <FolderCog className="h-5 w-5" />
              <h2 className="text-lg font-black uppercase">Persistence we implemented</h2>
            </div>
          </div>
          <div className="p-4 space-y-3">
            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">Supabase Postgres</div>
              <div className="mt-1 text-sm font-bold text-black/80">
                Jobs, products, and job logs are persisted so the UI can load history reliably (not only in-memory).
              </div>
            </div>
            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">Supabase Storage</div>
              <div className="mt-1 text-sm font-bold text-black/80">
                Uploaded and generated assets are stored in a bucket so they can be accessed by Jobs/Products pages.
              </div>
            </div>
            <div className="border-2 border-black bg-pink-100 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">Pricing update</div>
              <div className="mt-1 text-sm font-bold text-black/80">
                We updated pricing across frontend + backend to: <span className="font-black text-black">0.05 USDC base</span> + <span className="font-black text-black">0.01 USDC per extra variant</span>.
              </div>
            </div>
          </div>
        </div>

        <div className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
          <div className="bg-yellow-300 border-b-[3px] border-black p-4">
            <div className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              <h2 className="text-lg font-black uppercase">Developer tooling we added</h2>
            </div>
          </div>
          <div className="p-4 space-y-3">
            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">Wallet setup scripts</div>
              <div className="mt-1 text-sm font-bold text-black/80">
                Scripts to bootstrap the test payer wallet and drip testnet USDC so the demo can be repeated.
              </div>
            </div>
            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">In-app balance UX</div>
              <div className="mt-1 text-sm font-bold text-black/80">
                Merchant Studio shows the test payer USDC balance in the header and sidebar with refresh controls.
              </div>
            </div>
            <div className="border-2 border-black bg-gray-50 p-3">
              <div className="text-xs font-black uppercase tracking-widest text-black/60">Brutalist UI system</div>
              <div className="mt-1 text-sm font-bold text-black/80">
                We redesigned the shell + pages to a consistent brutalist palette (amber/black/pink), tight spacing, thick borders, sharp shadows, and consistent button/input primitives.
              </div>
            </div>
          </div>
        </div>
      </div>

      {!embedded && (
        <div className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-sm font-black text-black">Want to try it now?</div>
              <div className="mt-1 text-xs text-black/70 font-bold">
                Start a new generation, then watch the pipeline run and finalize with a payment receipt (tx hash).
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/create">
                <Button>
                  Start Generation <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/billing">
                <Button variant="secondary">
                  Billing & Wallet <ExternalLink className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/jobs">
                <Button variant="secondary">View Jobs</Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {showInternalNotes && !embedded && (
        <div className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
          <div className="bg-pink-200 border-b-[3px] border-black p-4">
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              <h2 className="text-lg font-black uppercase">What we can add later (internal)</h2>
            </div>
          </div>
          <div className="p-4 space-y-3 text-sm font-bold text-black/80">
            <div className="border-2 border-black bg-gray-50 p-3">
              - Make generation stages reflect real backend progress events (instead of simulated ETA) via streaming logs / realtime updates.
            </div>
            <div className="border-2 border-black bg-gray-50 p-3">
              - Add storefront checkout with real USDC payment verification (orders) and unify receipts across jobs + orders.
            </div>
            <div className="border-2 border-black bg-gray-50 p-3">
              - Add Gateway/CCTP-style funding flows for users (cross-chain USDC), then settle on Arc.
            </div>
            <div className="border-2 border-black bg-gray-50 p-3">
              - Harden auth + roles + RLS policies across Supabase tables, and add admin analytics (spend, conversion, job success).
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

