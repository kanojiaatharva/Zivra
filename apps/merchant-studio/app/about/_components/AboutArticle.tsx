'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ExternalLink, FlaskConical } from 'lucide-react';
import { Button, Page } from '../../components/ui';
import { cn } from '../../lib/cn';

function ScrollProgress() {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const update = () => {
      const el = document.documentElement;
      const scrollTop = window.scrollY || el.scrollTop || 0;
      const height = Math.max(1, el.scrollHeight - el.clientHeight);
      setPct(Math.max(0, Math.min(100, (scrollTop / height) * 100)));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update as any);
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      <div className="h-2 border-b-[3px] border-black bg-white">
        <div
          className="h-full bg-yellow-300"
          style={{ width: `${pct}%`, transition: 'width 90ms linear' }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

function Kicker({ children }: { children: React.ReactNode }) {
  return <div className="text-[10px] font-black uppercase tracking-widest text-black/60">{children}</div>;
}

function SectionCard({
  id,
  title,
  subtitle,
  tone = 'yellow',
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  tone?: 'yellow' | 'pink' | 'white';
  children: React.ReactNode;
}) {
  const headerTone = tone === 'pink' ? 'bg-pink-200' : tone === 'white' ? 'bg-white' : 'bg-yellow-300';
  return (
    <section
      id={id}
      className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden"
    >
      <div className={cn('border-b-[3px] border-black p-4', headerTone)}>
        <div className="space-y-1">
          <h2 className="text-lg font-black uppercase tracking-tight text-black">{title}</h2>
          {subtitle && <p className="text-xs font-bold text-black/70">{subtitle}</p>}
        </div>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Anchor({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-2 rounded-lg border-[3px] border-black bg-white px-3 py-2 text-xs font-black uppercase tracking-widest text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:bg-pink-100 hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
    >
      {children}
    </a>
  );
}

export function AboutArticle({
  embedded = false,
  showScrollProgress = false,
}: {
  embedded?: boolean;
  showScrollProgress?: boolean;
}) {
  const toc = useMemo(
    () => [
      { id: 'overview', label: 'Overview' },
      { id: 'architecture', label: 'Architecture' },
      { id: 'flow', label: 'End-to-end flow' },
      { id: 'payments', label: 'Payments + verification' },
      { id: 'ai', label: 'AI generation' },
      { id: 'storage', label: 'Persistence' },
      { id: 'storefront', label: 'Storefront' },
      { id: 'testing', label: 'Testing tools' },
    ],
    []
  );

  const body = (
    <main className="min-h-[calc(100vh-24px)] text-black">
      <div className="mx-auto max-w-4xl px-6 md:px-8 pt-8 pb-20 font-mono text-sm leading-relaxed">
        <article className="space-y-6 md:space-y-8">
          {/* Hero */}
          <section className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
            <div className="bg-yellow-300 border-b-[3px] border-black p-4">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="min-w-0">
                  <h1 className="text-2xl md:text-3xl font-black text-black tracking-tight">ARC — AGENTIC RETAIL COMMERCE</h1>
                  <p className="mt-2 text-xs md:text-sm font-bold text-black/70">
                    A full-stack demo where a merchant generates product media, settles a real USDC payment on Arc testnet, persists assets to Supabase,
                    and publishes a product that appears in a storefront.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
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
              </div>
            </div>

            <div className="p-4 space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="border-2 border-black bg-gray-50 p-3">
                  <Kicker>Payment rail</Kicker>
                  <div className="mt-1 font-black">Arc Testnet + USDC</div>
                </div>
                <div className="border-2 border-black bg-gray-50 p-3">
                  <Kicker>Durable media</Kicker>
                  <div className="mt-1 font-black">Supabase Storage</div>
                </div>
                <div className="border-2 border-black bg-gray-50 p-3">
                  <Kicker>Apps</Kicker>
                  <div className="mt-1 font-black">Merchant Studio + Storefront</div>
                </div>
              </div>

              <div className="border-2 border-black bg-white p-3">
                <Kicker>Jump to</Kicker>
                <div className="mt-3 flex flex-wrap gap-2">
                  {toc.map((t) => (
                    <Anchor key={t.id} href={`#${t.id}`}>
                      {t.label}
                    </Anchor>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Overview */}
          <SectionCard
            id="overview"
            title="What this project does"
            subtitle="Only what exists in this repo: generation jobs, Arc payment proof, storage persistence, and storefront publishing."
          >
            <div className="space-y-4">
              <p className="font-bold text-black/80">
                ARC ties together three moving parts into a single, demoable pipeline:
                <span className="text-black"> (1) a merchant-facing studio</span>, <span className="text-black">(2) an API</span>, and{' '}
                <span className="text-black">(3) a consumer storefront</span>.
                The critical constraint is that the payment proof (Arc tx hash) and the deliverables (images/video) stay linked and durable.
              </p>

              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Core contract (product truth)</Kicker>
                <div className="mt-2 space-y-2 font-bold text-black/80">
                  <div>
                    - A <span className="text-black font-black">job</span> represents one paid generation run.
                  </div>
                  <div>
                    - A job stores the <span className="text-black font-black">Arc tx hash</span> (payment proof), plus generation logs and outputs.
                  </div>
                  <div>
                    - A <span className="text-black font-black">product</span> stores the final media URLs and publish state.
                  </div>
                  <div>
                    - Storefront lists <span className="text-black font-black">published products</span> directly from the API.
                  </div>
                </div>
              </div>

              <details className="border-2 border-black rounded-lg p-3">
                <summary className="cursor-pointer font-black uppercase tracking-widest text-xs text-black">
                  View system map (apps + services)
                </summary>
                <pre className="mt-3 overflow-x-auto bg-white border-2 border-black p-3 text-xs leading-snug">
{`apps/
  merchant-studio/   → merchant UI (create jobs, track jobs/products, billing, testing)
  storefront/        → consumer UI (browse products, preview video, checkout UI)
services/
  api/               → Express API (jobs, products, orders, generation, web3 lab tools)

Supabase (Postgres + Storage)
  tables: products, jobs, job_logs
  buckets: uploads (source files), generated (final durable assets)

Arc testnet (USDC)
  tx hash is captured + verified and stored with the job/product`}
                </pre>
              </details>
            </div>
          </SectionCard>

          {/* Architecture */}
          <SectionCard id="architecture" title="Architecture (repo truth)" subtitle="Where each capability lives in this monorepo." tone="white">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="border-2 border-black bg-gray-50 p-3 space-y-2">
                <Kicker>Merchant Studio</Kicker>
                <div className="font-bold text-black/80 space-y-1">
                  <div>- Job creation UX: uploads + variants + payment step.</div>
                  <div>- Live job tracking: status, tx hash, logs, deliverables.</div>
                  <div>- Product management: publish/unpublish, preview media.</div>
                  <div>- Testing page: AI pipeline + Web3 lab in one place.</div>
                </div>
                <div className="pt-2">
                  <span className="font-black text-black">Location:</span> <span className="font-bold">`apps/merchant-studio/`</span>
                </div>
              </div>

              <div className="border-2 border-black bg-gray-50 p-3 space-y-2">
                <Kicker>API (source of truth)</Kicker>
                <div className="font-bold text-black/80 space-y-1">
                  <div>- Products: list/search, publish state, media URLs.</div>
                  <div>- Jobs: quote (402), create (requires payment), status + logs.</div>
                  <div>- Generation: prompts → images → video → persistence.</div>
                  <div>- Web3 lab: Arc RPC + Circle wallet tools + test payer.</div>
                </div>
                <div className="pt-2">
                  <span className="font-black text-black">Location:</span> <span className="font-bold">`services/api/`</span>
                </div>
              </div>

              <div className="border-2 border-black bg-gray-50 p-3 space-y-2 md:col-span-2">
                <Kicker>Storefront</Kicker>
                <div className="font-bold text-black/80 space-y-1">
                  <div>- Fetches published products from the API and renders a luxury/brutalist grid.</div>
                  <div>- Uses product `assets.video` for hover preview where available.</div>
                  <div>- Product detail page renders a video + image grid for the product.</div>
                </div>
                <div className="pt-2">
                  <span className="font-black text-black">Location:</span> <span className="font-bold">`apps/storefront/`</span>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Flow */}
          <SectionCard id="flow" title="End-to-end flow" subtitle="From merchant upload → on-chain payment proof → durable media → storefront listing.">
            <div className="space-y-4">
              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Step 0 — Merchant inputs</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-1">
                  <div>- Upload reference images (front/back) used as the visual anchor.</div>
                  <div>- Choose category + variants (e.g. S/M/L).</div>
                  <div>- The UI prepares a job request but does not create a job until payment proof exists.</div>
                </div>
              </div>

              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Step 1 — Quote (x402-style)</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-2">
                  <div>
                    The API supports a paywall-like quote endpoint: it returns HTTP <span className="text-black font-black">402</span> with a
                    <span className="text-black font-black"> `PAYMENT-REQUIRED`</span> header describing recipient + amount + chain.
                  </div>
                  <div className="text-xs text-black/70 font-bold">
                    Pricing is deterministic: <span className="text-black font-black">0.05 USDC base</span> +{' '}
                    <span className="text-black font-black">0.01 USDC</span> per extra variant.
                  </div>
                </div>
              </div>

              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Step 2 — Pay (Arc tx hash)</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-1">
                  <div>- A payment is executed on Arc testnet in USDC.</div>
                  <div>- The resulting Arc transaction hash becomes the “payment signature” carried to the API.</div>
                  <div>
                    - The API only proceeds if it can verify the tx status and (best-effort) that the recipient received at least the required amount.
                  </div>
                </div>
              </div>

              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Step 3 — Create job + persist inputs</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-1">
                  <div>- The API uploads input files into Supabase Storage bucket <span className="text-black font-black">`uploads`</span>.</div>
                  <div>- A product record is created/updated in Supabase Postgres.</div>
                  <div>- A job record is inserted, including the tx hash and initial logs.</div>
                </div>
              </div>

              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Step 4 — Generate deliverables + make them durable</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-1">
                  <div>- Prompts are built, then images and a looping video are generated.</div>
                  <div>
                    - If outputs are transient URLs (e.g. Replicate delivery links), the API downloads and re-uploads them to Supabase Storage bucket{' '}
                    <span className="text-black font-black">`generated`</span>.
                  </div>
                  <div>- The job/product are updated with final public Supabase URLs.</div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Payments */}
          <SectionCard
            id="payments"
            title="Payments + verification (Arc + USDC)"
            subtitle="What the backend actually checks before accepting a job."
            tone="pink"
          >
            <div className="space-y-4">
              <p className="font-bold text-black/80">
                The backend treats the incoming payment proof as an Arc transaction hash. Verification is RPC-based and uses receipt + logs so the demo can
                show a real explorer link.
              </p>

              <div className="border-2 border-black bg-white p-3">
                <Kicker>Verification logic</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-2">
                  <div>- Fetch transaction receipt from Arc RPC.</div>
                  <div>- Require receipt status <span className="text-black font-black">0x1</span> (success).</div>
                  <div>
                    - If a merchant recipient address is configured, accept either:
                    <div className="mt-2 ml-4 space-y-1">
                      <div>- Native transfer: tx.to matches the recipient.</div>
                      <div>
                        - ERC-20 transfer: receipt logs contain an <span className="text-black font-black">ERC-20 Transfer</span> to the recipient with
                        value \(\ge\) required USDC amount (6 decimals).
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <details className="border-2 border-black rounded-lg p-3 bg-gray-50">
                <summary className="cursor-pointer font-black uppercase tracking-widest text-xs text-black">
                  View how the API asks for payment (402 header)
                </summary>
                <div className="mt-3 font-bold text-black/80 space-y-2">
                  <div>
                    If the client calls the quote endpoint (or tries to create a job without a payment signature), the API responds with HTTP 402 and a
                    `PAYMENT-REQUIRED` header that includes:
                  </div>
                  <ul className="ml-5 list-disc space-y-1">
                    <li>recipient (merchant pay-to address)</li>
                    <li>amount (USDC)</li>
                    <li>rpcUrl + explorerBase for Arc testnet</li>
                  </ul>
                </div>
              </details>
            </div>
          </SectionCard>

          {/* AI */}
          <SectionCard id="ai" title="AI generation pipeline" subtitle="Prompt planning → image generation → looping video generation.">
            <div className="space-y-4">
              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Safety + cost mode</Kicker>
                <div className="mt-2 font-bold text-black/80">
                  The API supports a <span className="text-black font-black">dummy generation mode</span> by default to avoid expensive model calls during
                  demos. When enabled, it returns stable placeholder assets; when disabled, it runs the full pipeline.
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="border-2 border-black bg-white p-3">
                  <Kicker>Prompt builder</Kicker>
                  <div className="mt-2 font-bold text-black/80 space-y-1">
                    <div>- Uses OpenAI to generate a structured prompt plan.</div>
                    <div>- Produces multiple image prompts + a video prompt that stay consistent with the product.</div>
                  </div>
                </div>

                <div className="border-2 border-black bg-white p-3">
                  <Kicker>Image model</Kicker>
                  <div className="mt-2 font-bold text-black/80 space-y-1">
                    <div>
                      - Replicate model: <span className="text-black font-black">google/nano-banana</span>
                    </div>
                    <div>- Generates multiple product visuals from the reference images.</div>
                  </div>
                </div>

                <div className="border-2 border-black bg-white p-3 md:col-span-2">
                  <Kicker>Video model</Kicker>
                  <div className="mt-2 font-bold text-black/80 space-y-1">
                    <div>
                      - Replicate model: <span className="text-black font-black">google/veo-3.1-fast</span>
                    </div>
                    <div>- Uses the same base image as first and last frame for a seamless loop.</div>
                    <div>- Defaults to vertical, fashion-friendly output (9:16, 1080p) with audio disabled.</div>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Storage */}
          <SectionCard
            id="storage"
            title="Persistence (Supabase Postgres + Storage)"
            subtitle="The part that makes this a real product pipeline rather than a one-off generation demo."
          >
            <div className="space-y-4">
              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Tables</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-1">
                  <div>- `products`: name/category/price, images[], assets, published.</div>
                  <div>- `jobs`: tx hash, variants, status, files, assets, metadata, receipt.</div>
                  <div>- `job_logs`: structured log stream used by the UI to show progress.</div>
                </div>
              </div>

              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Storage buckets</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-1">
                  <div>
                    - <span className="text-black font-black">uploads</span>: raw merchant-provided inputs (front/back images).
                  </div>
                  <div>
                    - <span className="text-black font-black">generated</span>: durable public deliverables (final images + video).
                  </div>
                </div>
              </div>

              <div className="border-2 border-black bg-white p-3">
                <Kicker>Why we persist deliverables</Kicker>
                <div className="mt-2 font-bold text-black/80">
                  Model providers often return time-bound URLs. ARC makes deliverables stable by re-hosting them in Supabase Storage and storing only the
                  Supabase public URLs in `products` and `jobs`.
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Storefront */}
          <SectionCard id="storefront" title="Storefront publishing" subtitle="How a generated product becomes shoppable content." tone="white">
            <div className="space-y-4">
              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>Listing contract</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-1">
                  <div>- Storefront calls the API for products with `published=true`.</div>
                  <div>- Product cards use `assets.video` for hover preview when available.</div>
                  <div>- Product detail page renders the media and lets users add items to cart.</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link href="/products">
                  <Button variant="secondary">View Products in Studio</Button>
                </Link>
                <Link href="/jobs">
                  <Button variant="secondary">View Jobs in Studio</Button>
                </Link>
              </div>
            </div>
          </SectionCard>

          {/* Testing */}
          <SectionCard
            id="testing"
            title="Testing tools (Web Lab)"
            subtitle="A combined testing surface for both the AI pipeline and the Arc/Circle flows."
            tone="pink"
          >
            <div className="space-y-4">
              <div className="border-2 border-black bg-gray-50 p-3">
                <Kicker>What’s inside /web-lab</Kicker>
                <div className="mt-2 font-bold text-black/80 space-y-1">
                  <div>- Arc RPC health + tx verification (receipt + explorer link).</div>
                  <div>- Circle wallet utilities (user-controlled flows: initialize, create wallet, balances).</div>
                  <div>- Faucet drip helper for demos (cooldown-protected).</div>
                  <div>- Test payer endpoints for sponsored payments (developer-controlled wallet).</div>
                  <div>- x402-like paywall demo endpoints (quote + payment-required response).</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link href="/web-lab">
                  <Button>
                    Open Testing <FlaskConical className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#overview" className="text-xs font-black uppercase tracking-widest text-black underline">
                  Back to top
                </a>
              </div>
            </div>
          </SectionCard>

          {/* Footer */}
          <section className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <div className="text-sm font-black text-black">Try the pipeline end-to-end</div>
                <div className="text-xs font-bold text-black/70">
                  Create a job, pay with USDC on Arc testnet, then watch the product become durable + publishable.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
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
              </div>
            </div>
          </section>
        </article>
      </div>
    </main>
  );

  return (
    <>
      {showScrollProgress && !embedded ? <ScrollProgress /> : null}
      {embedded ? body : <Page className="pt-6">{body}</Page>}
    </>
  );
}

