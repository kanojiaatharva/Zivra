'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Play,
  Upload,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { apiBaseUrl } from '../lib/api';
import { cn } from '../lib/cn';
import { Button, Card, Input, Page } from '../components/ui';
import { AboutArticle } from '../about/_components/AboutArticle';
import {
  clearActiveGenerationJob,
  getActiveGenerationJob,
  patchActiveGenerationJob,
  setActiveGenerationJob,
  setLastGenerationJob,
} from '../lib/jobTracking';
import { ChallengeExecutor } from '../web3-lab/_components/ChallengeExecutor';

type Category = 'WOMAN' | 'MAN' | 'KIDS';

type GenerationFormState = {
  productName: string;
  category: Category;
  modelGender: 'woman' | 'man' | 'neutral';
  frontImage: File | null;
  backImage: File | null;
  sizes: string[];
};

type PaymentFlags = {
  quoteRequested: boolean;
  signatureGenerated: boolean;
  jobCreated: boolean;
  jobRunning: boolean;
  completed: boolean;
  failed: boolean;
};

type GenerationStage =
  | 'generate_prompts'
  | 'generate_images'
  | 'generate_video';

type StageStatus = 'queued' | 'running' | 'done' | 'failed';

interface MerchantStudioStep2Props {
  mode: 'test' | 'web3';
  productName: string;
  category: Category;
  sizes: string[];
  totalCostUsdc: number;
  baseCostUsdc: number;
  perVariantCostUsdc: number;
  variantCount: number;
  jobStatus?: '' | 'processing' | 'completed' | 'failed';
  jobId?: string;
  productId?: string;
  txHash?: string;
  paymentTxHash?: string;
  error?: string;
  paymentChallengeId?: string;
  paymentVerifying?: boolean;
  payTo?: string;
  circleAppId?: string;
  userToken?: string;
  encryptionKey?: string;
  onPaymentTxHash?: (hash: string) => void;
  onRequestPayment?: () => void;
  // Real AI generation assets
  generatedImages?: string[];
  videoUrl?: string | null;
  posterUrl?: string | null;
  jobLogs?: Array<{ ts: string; level: string; message: string; data?: unknown }>;
  timings?: Record<string, unknown> | null;
  // When we initiated the payment flow (for explaining older tx timestamps)
  paymentStartedAtMs?: number | null;
}

type FlowId = GenerationStage | 'payment';

const FLOW: { id: FlowId; label: string; icon: React.ReactNode }[] = [
  { id: 'generate_prompts', label: 'Generate Prompts', icon: <SparklesIcon /> },
  { id: 'generate_images', label: 'Generate Images', icon: <ImageIcon className="h-4 w-4" /> },
  { id: 'generate_video', label: 'Generate Video', icon: <Video className="h-4 w-4" /> },
  { id: 'payment', label: 'Collect Payment', icon: <Copy className="h-4 w-4" /> },
];

function SparklesIcon() {
  return <span className="inline-flex h-4 w-4 items-center justify-center font-black">✦</span>;
}

function formatMs(ms: number) {
  const clamped = Math.max(0, Math.floor(ms));
  const totalSec = Math.floor(clamped / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function MerchantStudioStep2({
  mode,
  productName,
  category,
  sizes,
  totalCostUsdc,
  baseCostUsdc,
  perVariantCostUsdc,
  variantCount,
  jobStatus,
  jobId,
  productId,
  txHash,
  paymentTxHash,
  error,
  paymentChallengeId,
  paymentVerifying,
  payTo,
  circleAppId,
  userToken,
  encryptionKey,
  onPaymentTxHash,
  onRequestPayment,
  generatedImages = [],
  videoUrl = null,
  posterUrl = null,
  jobLogs = [],
  timings = null,
  paymentStartedAtMs = null,
}: MerchantStudioStep2Props) {
  const [rightPanel, setRightPanel] = useState<'pipeline' | 'about'>('pipeline');
  const paymentStepsRef = useRef<HTMLDivElement | null>(null);
  const [paymentStepsOpen, setPaymentStepsOpen] = useState(true);
  const [copiedTx, setCopiedTx] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [currentId, setCurrentId] = useState<FlowId>('generate_prompts');
  const paymentRequestedRef = useRef(false);
  const OVERALL_ETA_MS = 150_000; // ~150s total pipeline ETA (single, not per-step)
  const PROCESSING_ETA_MS = 170_000; // 2m50s for "processing" header countdown
  const [runtime, setRuntime] = useState<Record<FlowId, { status: StageStatus; startedAt?: number; endedAt?: number }>>(() => {
    const base: any = {};
    for (const s of FLOW) base[s.id] = { status: 'queued' as const };
    base.generate_prompts = { status: 'running' as const, startedAt: Date.now() };
    return base as Record<FlowId, { status: StageStatus; startedAt?: number; endedAt?: number }>;
  });
  const [openMap, setOpenMap] = useState<Record<FlowId, boolean>>(() => {
    const base: any = {};
    for (const s of FLOW) base[s.id] = false;
    base.generate_prompts = true;
    return base as Record<FlowId, boolean>;
  });
  const detailPaneRef = useRef<HTMLDivElement | null>(null);

  const copy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTx(type);
    setTimeout(() => setCopiedTx(null), 2000);
  };

  const isFailed = jobStatus === 'failed';
  const isCompleted = jobStatus === 'completed';
  const isPaymentDone = Boolean(paymentTxHash);

  const categoryLabel = category === 'MAN' ? 'MAN' : category === 'KIDS' ? 'KIDS' : 'WOMAN';

  // Note: prompts and imageTiles removed - we now use real generated content from the backend
  const genStartedAtMs = useMemo(() => {
    if (typeof paymentStartedAtMs === 'number' && Number.isFinite(paymentStartedAtMs)) return paymentStartedAtMs;
    const firstTs = jobLogs?.[0]?.ts;
    if (typeof firstTs === 'string' && firstTs) {
      const n = Date.parse(firstTs);
      if (Number.isFinite(n)) return n;
    }
    return null;
  }, [jobLogs, paymentStartedAtMs]);

  const processingEtaRemainingMs = useMemo(() => {
    if (jobStatus !== 'processing') return null;
    if (!genStartedAtMs) return PROCESSING_ETA_MS;
    return Math.max(0, genStartedAtMs + PROCESSING_ETA_MS - now);
  }, [jobStatus, genStartedAtMs, now]);

  const toNum = (v: unknown): number | null => {
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) ? n : null;
  };

  const backendStageTookMs = useMemo(() => {
    const t = timings ?? null;
    const promptsMs = toNum((t as any)?.promptsMs);
    const imagesMs = toNum((t as any)?.imagesMs);
    const videoMs = toNum((t as any)?.videoMs);
    return {
      generate_prompts: promptsMs,
      generate_images: imagesMs,
      generate_video: videoMs,
      payment: null,
    } as Record<FlowId, number | null>;
  }, [timings]);
  const generationError = useMemo(() => {
    const trimmed = typeof error === 'string' ? error.trim() : '';
    const logs = Array.isArray(jobLogs) ? jobLogs : [];
    const lastErr = [...logs].reverse().find((l) => {
      const lvl = String((l as any)?.level ?? '').toLowerCase();
      const msg = String((l as any)?.message ?? '').toLowerCase();
      return lvl === 'error' || msg.includes('failed') || msg.includes('error');
    }) as { ts?: string; level?: string; message?: string; data?: unknown } | undefined;

    const data = lastErr?.data;
    const dataError =
      data && typeof data === 'object' && 'error' in (data as any) ? String((data as any).error ?? '') : typeof data === 'string' ? data : '';

    const message = trimmed || String(lastErr?.message ?? '') || dataError;
    if (!message.trim() && !data) return null;

    return {
      message: message.trim() || 'Generation failed',
      data: trimmed ? null : data,
      dataError: trimmed ? '' : dataError,
      ts: lastErr?.ts,
    };
  }, [error, jobLogs]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    // Terminal states override the simulation.
    if (isCompleted) {
      setRuntime((prev) => {
        const next: any = { ...prev };
        for (const s of FLOW) next[s.id] = { status: 'done', startedAt: prev[s.id].startedAt ?? Date.now(), endedAt: Date.now() };
        return next;
      });
      setCurrentId('payment');
      setOpenMap((prev) => ({ ...prev, payment: true }));
      return;
    }
    if (isFailed) {
      setRuntime((prev) => {
        const next: any = { ...prev };
        next[currentId] = { ...(next[currentId] ?? {}), status: 'failed', endedAt: Date.now() };
        return next;
      });
      setOpenMap((prev) => ({ ...prev, [currentId]: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCompleted, isFailed]);

  // Use real job logs to determine stage completion instead of timers
  useEffect(() => {
    if (isCompleted || isFailed) return;

    // Determine stage completion from actual job logs
    const hasPrompts = jobLogs.some(l => l.message.includes('Generated prompts') || l.message.includes('Prompts ready'));
    const hasImages = generatedImages.length > 0;
    const hasVideo = !!videoUrl;

    // Update runtime based on real progress
    setRuntime((prev) => {
      const next = { ...prev };

      // Prompts stage
      if (hasPrompts && prev.generate_prompts.status !== 'done') {
        next.generate_prompts = { status: 'done', startedAt: prev.generate_prompts.startedAt, endedAt: Date.now() };
      }

      // Images stage
      if (hasPrompts && prev.generate_images.status === 'queued') {
        next.generate_images = { status: 'running', startedAt: Date.now() };
      }
      if (hasImages && generatedImages.length >= 4 && prev.generate_images.status !== 'done') {
        next.generate_images = { status: 'done', startedAt: prev.generate_images.startedAt, endedAt: Date.now() };
      } else if (hasImages && prev.generate_images.status === 'queued') {
        next.generate_images = { status: 'running', startedAt: prev.generate_images.startedAt ?? Date.now() };
      }

      // Video stage
      if (hasImages && prev.generate_video.status === 'queued') {
        next.generate_video = { status: 'running', startedAt: Date.now() };
      }
      if (hasVideo && prev.generate_video.status !== 'done') {
        next.generate_video = { status: 'done', startedAt: prev.generate_video.startedAt, endedAt: Date.now() };
      }

      // Payment stage
      if (hasVideo && prev.payment.status === 'queued') {
        next.payment = { status: 'running', startedAt: Date.now() };
      }

      return next;
    });

    // Update currentId based on what's currently running
    if (!hasPrompts) {
      setCurrentId('generate_prompts');
    } else if (!hasImages || generatedImages.length < 4) {
      setCurrentId('generate_images');
    } else if (!hasVideo) {
      setCurrentId('generate_video');
    } else {
      setCurrentId('payment');
    }

    // Open the current stage panel
    setOpenMap((prev) => {
      const id = !hasPrompts ? 'generate_prompts' : !hasImages || generatedImages.length < 4 ? 'generate_images' : !hasVideo ? 'generate_video' : 'payment';
      if (prev[id]) return prev;
      return Object.fromEntries(FLOW.map((s) => [s.id, s.id === id])) as any;
    });
  }, [jobLogs, generatedImages, videoUrl, isCompleted, isFailed]);

  useEffect(() => {
    // Start payment/job as soon as Step 2 opens (so generation can actually run),
    // but guard against duplicate starts.
    if (paymentRequestedRef.current) return;
    if (jobId || paymentTxHash || paymentChallengeId) return;
    paymentRequestedRef.current = true;
    onRequestPayment?.();
  }, [jobId, paymentTxHash, paymentChallengeId, onRequestPayment]);

  useEffect(() => {
    // Auto-scroll to the current stage section (using page scroll).
    const container = detailPaneRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>(`[data-stage="${currentId}"]`);
    if (!el) return;
    // Use 'nearest' to only scroll if not already visible
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [currentId]);

  // Payment completion is driven by real state (tx hash + verification + job creation),
  // not by a client-side timer.

  const stageStatus = (id: FlowId): StageStatus => runtime[id]?.status ?? 'queued';
  const isStageRunning = (id: FlowId) => stageStatus(id) === 'running';
  const isStageDone = (id: FlowId) => stageStatus(id) === 'done';
  const isStageFailed = (id: FlowId) => stageStatus(id) === 'failed';

  const stageTookMs = (id: FlowId) => {
    const st = runtime[id];
    if (!st?.startedAt || !st?.endedAt) return null;
    return Math.max(0, st.endedAt - st.startedAt);
  };

  const stageTookMsDisplay = (id: FlowId) => {
    // Prefer backend timings (stable, accurate) when available.
    const back = backendStageTookMs[id];
    if (typeof back === 'number' && Number.isFinite(back)) return back;
    return stageTookMs(id);
  };

  // Note: revealCount removed - we now use real generated content counts

  const paymentStartedAgoMs = useMemo(() => {
    if (!paymentStartedAtMs) return null;
    const ms = Math.max(0, now - paymentStartedAtMs);
    return ms;
  }, [now, paymentStartedAtMs]);

  const activePaymentStep = useMemo(() => {
    const genDone = isStageDone('generate_video');
    if (!genDone) return 'gen';
    if (isFailed) return 'done';
    if (mode === 'web3' && !paymentChallengeId && !(payTo && payTo.trim())) return 'quote';
    if (mode === 'web3' && !paymentChallengeId) return 'challenge';
    if (!paymentTxHash) return 'exec';
    if (paymentVerifying) return 'confirm';
    if (!jobId) return 'job';
    if (jobStatus === 'processing') return 'run';
    return 'done';
  }, [isFailed, jobId, jobStatus, mode, payTo, paymentChallengeId, paymentTxHash, paymentVerifying, isStageDone]);

  useEffect(() => {
    if (rightPanel !== 'pipeline') return;
    if (!paymentStepsRef.current) return;
    if (currentId !== 'payment') return;
    const el = paymentStepsRef.current.querySelector<HTMLElement>(`[data-pay-step="${activePaymentStep}"]`);
    // Use 'nearest' to minimize jarring scrolls
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [activePaymentStep, currentId, rightPanel]);

  useEffect(() => {
    // After payment steps are "done", wait 2s then collapse the timeline to reduce scroll friction.
    if (currentId !== 'payment') return;
    if (activePaymentStep !== 'done') {
      if (!paymentStepsOpen) setPaymentStepsOpen(true);
      return;
    }
    if (!paymentStepsOpen) return;
    const t = window.setTimeout(() => setPaymentStepsOpen(false), 2000);
    return () => window.clearTimeout(t);
  }, [activePaymentStep, currentId, paymentStepsOpen]);

  return (
    <div className="bg-white border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
      {/* Header */}
      <div className="bg-yellow-400 border-b-4 border-black p-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight">Generate → Pay</h2>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className={cn('h-9 px-3', rightPanel === 'pipeline' ? 'bg-yellow-300' : '')}
              onClick={() => setRightPanel('pipeline')}
              type="button"
            >
              Generation Pipeline
            </Button>
            <Button
              variant="secondary"
              className={cn(
                'h-9 px-3 bg-pink-100 hover:bg-pink-200',
                rightPanel === 'about' ? 'bg-pink-300' : ''
              )}
              onClick={() => setRightPanel('about')}
              type="button"
            >
              About
            </Button>
            {jobStatus && (
              <>
                <div className="border-2 border-black bg-white px-2 py-1 text-xs font-black uppercase">
                  {jobStatus}
                </div>
                {jobStatus === 'processing' && processingEtaRemainingMs != null && (
                  <div className="border-2 border-black bg-pink-100 px-2 py-1 text-xs font-black uppercase">
                    ETA {formatMs(processingEtaRemainingMs)}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {!isCompleted && !isFailed && (
        <div className="border-b-4 border-black bg-white p-3">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="text-xs font-bold text-black/80">
              Keep this tab open while we generate. While you wait, open <span className="font-black text-black">About</span> to see how we built this.
            </div>
          </div>
        </div>
      )}

      {/* Queue + Detail */}
      <div className="grid gap-0 md:grid-cols-[280px_1fr] md:divide-x-4 md:divide-black">
        {/* Left: sticky queue */}
        <div className="p-4 md:p-6">
          <div className="md:sticky md:top-4 space-y-4">
            <div className="bg-yellow-400 border-[3px] border-black px-3 py-2 inline-block shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
              <h3 className="text-sm font-black uppercase tracking-widest">Queue</h3>
            </div>

            <div className="space-y-3">
              {FLOW.map((s) => {
                const st = stageStatus(s.id);
                const active = s.id === currentId;
                const bg =
                  st === 'failed'
                    ? 'bg-pink-200'
                    : st === 'done'
                      ? 'bg-green-100'
                      : st === 'running'
                        ? 'bg-yellow-200'
                        : 'bg-gray-100';
                const dot =
                  st === 'failed'
                    ? 'bg-pink-500 text-white'
                    : st === 'done'
                      ? 'bg-green-500 text-white'
                      : st === 'running'
                        ? 'bg-black text-yellow-300'
                        : 'bg-white';

                const took = stageTookMs(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setOpenMap((prev) => ({ ...prev, [s.id]: true }));
                      // Small delay to let content expand before scrolling
                      setTimeout(() => {
                        const container = detailPaneRef.current;
                        const el = container?.querySelector<HTMLElement>(`[data-stage="${s.id}"]`);
                        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }, 50);
                    }}
                    className={cn(
                      'w-full text-left border-[3px] border-black p-3 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] transition-all',
                      bg,
                      active ? 'translate-x-[-1px] translate-y-[-1px] shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]' : 'hover:bg-pink-100'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn('h-8 w-8 border-[3px] border-black flex items-center justify-center', dot)}>
                        {st === 'done' ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : st === 'running' ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : st === 'failed' ? (
                          <XCircle className="h-5 w-5" />
                        ) : (
                          <span className="text-black">{s.icon}</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-black uppercase">{s.label}</div>
                        <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-widest text-black/70">
                          <span>{st}</span>
                          {stageTookMsDisplay(s.id) != null ? <span>{formatMs(stageTookMsDisplay(s.id) as number)}</span> : <span>—</span>}
                        </div>
                      </div>
                      <div className="text-black/70">{active ? <ChevronRight className="h-4 w-4" /> : null}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="border-[3px] border-black bg-white p-3 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
              <div className="text-[10px] font-black uppercase tracking-widest text-black/60">Overall</div>
              <div className="mt-2 h-3 bg-black">
                <motion.div
                  className="h-full bg-gradient-to-r from-yellow-400 via-pink-400 to-blue-400"
                  initial={{ width: '0%' }}
                  animate={{
                    width: `${(FLOW.filter((s) => stageStatus(s.id) === 'done').length / FLOW.length) * 100}%`,
                  }}
                  transition={{ duration: 0.35 }}
                />
              </div>
              <div className="mt-2 text-xs font-black">
                {FLOW.filter((s) => stageStatus(s.id) === 'done').length} / {FLOW.length} Complete
              </div>
              {!isCompleted && !isFailed && (
                <div className="mt-1 text-[10px] font-black uppercase tracking-widest text-black/60">ETA ~{formatMs(OVERALL_ETA_MS)}</div>
              )}
            </div>
          </div>
        </div>

        {/* Right: detail */}
        <div className="p-4 md:p-6 border-t-4 md:border-t-0 border-black">
          {rightPanel === 'about' ? (
            <div ref={detailPaneRef}>
              <AboutArticle embedded />
            </div>
          ) : (
            <div ref={detailPaneRef} className="space-y-4">
              {generationError && (
                <div className="border-[3px] border-black bg-pink-100 p-3 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-black uppercase tracking-widest text-black/60">Error</div>
                      <div className="mt-1 text-sm font-black text-black">{generationError.message}</div>
                      {generationError.dataError ? (
                        <div className="mt-2 border-2 border-black bg-white p-2 font-mono text-[11px] text-black/80 whitespace-pre-wrap break-all">
                          {generationError.dataError}
                        </div>
                      ) : null}
                      {!generationError.dataError && generationError.data != null ? (
                        <pre className="mt-2 border-2 border-black bg-white p-2 font-mono text-[11px] text-black/80 whitespace-pre-wrap break-all max-h-48 overflow-auto">
                          {typeof generationError.data === 'string' ? generationError.data : JSON.stringify(generationError.data, null, 2)}
                        </pre>
                      ) : null}
                    </div>
                    <div className="h-10 w-10 border-4 border-black bg-white flex items-center justify-center shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                      <XCircle className="h-6 w-6 text-black" />
                    </div>
                  </div>
                </div>
              )}
              {FLOW.map((s) => {
                const st = stageStatus(s.id);
                const isOpen = Boolean(openMap[s.id]);
                const headerBg =
                  st === 'failed'
                    ? 'bg-pink-200'
                    : st === 'done'
                      ? 'bg-green-100'
                      : st === 'running'
                        ? 'bg-yellow-200'
                        : 'bg-gray-50';

                return (
                  <div key={s.id} data-stage={s.id} className="border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMap((prev) => ({ ...prev, [s.id]: !prev[s.id] }));
                      }}
                      className={cn(
                        'w-full text-left border-b-[3px] border-black p-3 flex items-center gap-3',
                        headerBg,
                        s.id === currentId ? 'bg-yellow-300' : ''
                      )}
                    >
                      <div className="h-8 w-8 border-[3px] border-black bg-white flex items-center justify-center">
                        {st === 'done' ? <CheckCircle2 className="h-5 w-5 text-green-700" /> : st === 'running' ? <Loader2 className="h-5 w-5 animate-spin" /> : st === 'failed' ? <XCircle className="h-5 w-5 text-pink-700" /> : <span className="text-black">{s.icon}</span>}
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-black uppercase">{s.label}</div>
                        <div className="mt-0.5 text-[10px] font-black uppercase tracking-widest text-black/70">
                          {st === 'running'
                            ? 'RUNNING'
                            : st === 'done'
                              ? `DONE${stageTookMsDisplay(s.id) != null ? ` · ${formatMs(stageTookMsDisplay(s.id) as number)}` : ''}`
                              : st === 'failed'
                                ? 'FAILED'
                                : 'QUEUED'}
                        </div>
                      </div>
                      <div className="h-8 w-8 border-[3px] border-black bg-white flex items-center justify-center">
                        {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </div>
                    </button>

                    {isOpen ? (
                      <div className="p-3">
                        {s.id === 'generate_prompts' && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-xs font-black uppercase tracking-widest text-black/60">Prompts (GPT-5)</div>
                              <div className="text-xs font-black">
                                {jobLogs.some(l => l.message.includes('Generated prompts')) ? '✓ Ready' : isStageRunning('generate_prompts') ? 'Building...' : 'Waiting'}
                              </div>
                            </div>
                            <div className="space-y-2">
                              {/* Show real prompt generation logs */}
                              {jobLogs.filter(l =>
                                l.message.includes('prompt') ||
                                l.message.includes('Prompt') ||
                                l.message.includes('GPT') ||
                                l.message.includes('Building')
                              ).slice(-5).map((l, i) => (
                                <div key={i} className="border-2 border-black bg-black text-green-400 font-mono text-xs p-2">
                                  <span className="text-gray-500">→</span> {l.message}
                                </div>
                              ))}
                              {jobLogs.length === 0 && isStageRunning('generate_prompts') && (
                                <div className="border-2 border-black bg-black text-green-400 font-mono text-xs p-2 flex items-center gap-2">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  <span>Building prompts with GPT-5...</span>
                                </div>
                              )}
                              {jobLogs.length === 0 && !isStageRunning('generate_prompts') && (
                                <div className="text-xs text-black/40 font-bold">Waiting to start...</div>
                              )}
                            </div>
                          </div>
                        )}

                        {s.id === 'generate_images' && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-xs font-black uppercase tracking-widest text-black/60">Images</div>
                              <div className="text-xs font-black">
                                {generatedImages.length}/4 generated
                              </div>
                            </div>
                            <div className="grid grid-cols-4 gap-3">
                              {[0, 1, 2, 3].map((i) => {
                                const imgUrl = generatedImages[i];
                                const hasImage = !!imgUrl;
                                return (
                                  <div
                                    key={`img-${i}`}
                                    className={cn(
                                      'aspect-[9/16] border-[3px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden relative',
                                      hasImage ? 'bg-black' : 'bg-gray-100'
                                    )}
                                  >
                                    {hasImage ? (
                                      <img
                                        src={imgUrl}
                                        alt={`Generated ${i + 1}`}
                                        className="absolute inset-0 w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="absolute inset-0 flex items-center justify-center">
                                        {isStageRunning('generate_images') ? (
                                          <Loader2 className="h-6 w-6 animate-spin text-black/40" />
                                        ) : (
                                          <div className="text-[10px] font-black uppercase text-black/40">waiting</div>
                                        )}
                                      </div>
                                    )}
                                    <div className="absolute top-2 left-2 border-2 border-black bg-yellow-300 px-2 py-1 text-[10px] font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                                      #{i + 1}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {s.id === 'generate_video' && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-xs font-black uppercase tracking-widest text-black/60">Video</div>
                              <div className="text-xs font-black">
                                {videoUrl ? '✓ Generated' : isStageRunning('generate_video') ? 'Generating...' : 'Waiting'}
                              </div>
                            </div>
                            <div className="mx-auto w-full max-w-[280px] aspect-[9/16] border-[3px] border-black bg-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] overflow-hidden relative">
                              {videoUrl ? (
                                <video
                                  key={videoUrl}
                                  src={videoUrl}
                                  className="absolute inset-0 w-full h-full object-cover"
                                  controls
                                  autoPlay
                                  loop
                                  muted
                                  playsInline
                                />
                              ) : (
                                <div className="absolute inset-0 flex items-center justify-center">
                                  {isStageRunning('generate_video') ? (
                                    <div className="text-center">
                                      <Loader2 className="h-8 w-8 animate-spin text-green-400 mx-auto mb-2" />
                                      <div className="text-xs font-black uppercase text-green-400">Generating video...</div>
                                      <div className="text-[10px] text-green-400/60 mt-1">Veo 3.1-fast</div>
                                    </div>
                                  ) : (
                                    <div className="text-center text-white/40">
                                      <Video className="h-8 w-8 mx-auto mb-2 opacity-60" />
                                      <div className="text-xs font-black uppercase">Waiting for images</div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            {/* Show real logs for video stage */}
                            {jobLogs.filter(l => l.message.includes('Veo') || l.message.includes('video')).slice(-3).map((l, i) => (
                              <div key={i} className="text-xs font-mono bg-black text-green-400 p-2">
                                <span className="text-gray-500">→</span> {l.message}
                              </div>
                            ))}
                          </div>
                        )}

                        {s.id === 'payment' && (
                          <div className="space-y-3">
                            <div className="text-xs font-black uppercase tracking-widest text-black/60">Payment (last step)</div>

                            <div className="border-[3px] border-black bg-yellow-50 p-3 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="text-xs font-black uppercase tracking-widest text-black/60">Conclusion</div>
                                  <div className="mt-1 text-lg font-black text-black">
                                    {isFailed ? 'PAYMENT / JOB FAILED' : isCompleted ? 'ALL SET — PAYMENT CONFIRMED' : isPaymentDone ? 'PAYMENT CONFIRMED' : 'FINALIZING PAYMENT'}
                                  </div>
                                  <div className="mt-1 text-xs text-black/70 font-bold">
                                    {isFailed
                                      ? 'Something went wrong during the finalization. You can retry payment or go back and start again.'
                                      : isCompleted
                                        ? 'Generation pipeline finished, payment verified on Arc testnet, and your job is complete.'
                                        : isPaymentDone
                                          ? 'Payment verified on Arc testnet. Creating / running your job now.'
                                          : 'We are finalizing the on-chain payment verification after generation.'}
                                  </div>
                                  {isCompleted && productId ? (
                                    <div className="mt-2 text-xs font-bold text-black">
                                      You can see your product:{' '}
                                      <Link
                                        href={`/products/${productId}`}
                                        className="underline decoration-[3px] underline-offset-2 hover:bg-pink-100 border-2 border-black px-1 py-0.5"
                                      >
                                        Open product
                                      </Link>
                                    </div>
                                  ) : null}
                                  <div className="mt-2 border-2 border-black bg-white p-2 text-xs font-bold text-black/80">
                                    <div className="font-black uppercase text-black/60 text-[10px] tracking-widest">Why does the payment look older?</div>
                                    <div className="mt-1">
                                      Payment is initiated when you start the generation run (so the backend can create the job). This final step is where we
                                      verify/confirm it on Arc—so the tx timestamp may be a few minutes earlier.
                                      {paymentStartedAgoMs != null ? (
                                        <span className="font-mono"> (started ~{formatMs(paymentStartedAgoMs)} ago)</span>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                                <div className="border-4 border-black bg-white px-3 py-2 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                                  <div className="text-[10px] font-black uppercase tracking-widest text-black/60">Total</div>
                                  <div className="font-mono text-xl font-black tabular-nums">{totalCostUsdc.toFixed(2)} USDC</div>
                                </div>
                              </div>

                              <div className="mt-3 grid gap-3 md:grid-cols-2">
                                <div className="border-2 border-black bg-white p-3">
                                  <div className="text-xs font-black uppercase tracking-widest text-black/60">Payment breakdown</div>
                                  <div className="mt-2 space-y-2 text-sm font-black">
                                    <div className="flex items-center justify-between">
                                      <span>Base</span>
                                      <span className="font-mono tabular-nums">{baseCostUsdc.toFixed(2)} USDC</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <span>Variants</span>
                                      <span className="font-mono tabular-nums">
                                        {variantCount} × {perVariantCostUsdc.toFixed(2)} = {(variantCount * perVariantCostUsdc).toFixed(2)} USDC
                                      </span>
                                    </div>
                                    <div className="h-[3px] bg-black" />
                                    <div className="flex items-center justify-between text-base">
                                      <span>Total sent</span>
                                      <span className="font-mono tabular-nums">{totalCostUsdc.toFixed(2)} USDC</span>
                                    </div>
                                  </div>
                                  <div className="mt-2 text-xs text-black/70 font-bold">
                                    Token: <span className="font-black text-black">USDC</span> · Network:{' '}
                                    <span className="font-black text-black">Arc Testnet</span>
                                  </div>
                                </div>

                                <div className="border-2 border-black bg-white p-3">
                                  <div className="text-xs font-black uppercase tracking-widest text-black/60">Context</div>
                                  <div className="mt-2 space-y-2 text-xs font-bold text-black/80">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-black uppercase text-black/60">Mode</span>
                                      <span className="font-black text-black">{mode === 'test' ? 'TEST PAYER (SPONSORED)' : 'WEB3 WALLET'}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-black uppercase text-black/60">Product</span>
                                      <span className="font-black text-black truncate max-w-[220px]">{productName || '—'}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-black uppercase text-black/60">Category</span>
                                      <span className="font-black text-black">{categoryLabel}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-black uppercase text-black/60">Sizes</span>
                                      <span className="font-black text-black">{(sizes?.length ? sizes : ['M']).join(', ')}</span>
                                    </div>
                                    {payTo && (
                                      <div className="mt-2 border-2 border-black bg-gray-50 p-2">
                                        <div className="text-[10px] font-black uppercase tracking-widest text-black/60">Recipient</div>
                                        <div className="mt-1 font-mono text-[11px] break-all text-black">{payTo}</div>
                                      </div>
                                    )}
                                    {(jobId || productId) && (
                                      <div className="mt-2 grid gap-2">
                                        {jobId && (
                                          <div className="border-2 border-black bg-gray-50 p-2">
                                            <div className="text-[10px] font-black uppercase tracking-widest text-black/60">Job ID</div>
                                            <div className="mt-1 font-mono text-[11px] break-all text-black">{jobId}</div>
                                          </div>
                                        )}
                                        {productId && (
                                          <div className="border-2 border-black bg-gray-50 p-2">
                                            <div className="text-[10px] font-black uppercase tracking-widest text-black/60">Product ID</div>
                                            <div className="mt-1 font-mono text-[11px] break-all text-black">{productId}</div>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="border-2 border-black bg-white p-3">
                              <button
                                type="button"
                                onClick={() => setPaymentStepsOpen((v) => !v)}
                                className="w-full flex items-center justify-between gap-2"
                              >
                                <div className="text-xs font-black uppercase">Payment steps</div>
                                <div className="h-7 w-7 border-2 border-black bg-white flex items-center justify-center">
                                  {paymentStepsOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                </div>
                              </button>

                              {paymentStepsOpen ? (
                                <div ref={paymentStepsRef} className="mt-3 space-y-2">
                                  {(() => {
                                    const step = (
                                      key: string,
                                      label: string,
                                      state: 'queued' | 'running' | 'done' | 'failed',
                                      hint?: string
                                    ) => (
                                      <div key={key} data-pay-step={key} className="flex items-start gap-3">
                                        <div
                                          className={cn(
                                            'mt-0.5 h-6 w-6 border-2 border-black flex items-center justify-center',
                                            state === 'done'
                                              ? 'bg-green-300'
                                              : state === 'running'
                                                ? 'bg-yellow-300'
                                                : state === 'failed'
                                                  ? 'bg-pink-300'
                                                  : 'bg-white'
                                          )}
                                        >
                                          {state === 'done' ? (
                                            <Check className="h-4 w-4" />
                                          ) : state === 'running' ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                          ) : state === 'failed' ? (
                                            <X className="h-4 w-4" />
                                          ) : (
                                            <Clock className="h-4 w-4" />
                                          )}
                                        </div>
                                        <div className="flex-1">
                                          <div className="flex items-center justify-between gap-2">
                                            <div className="text-xs font-black uppercase">{label}</div>
                                            <div className="border-2 border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-widest">
                                              {state}
                                            </div>
                                          </div>
                                          {hint && <div className="mt-1 text-xs text-black/70 font-bold">{hint}</div>}
                                        </div>
                                      </div>
                                    );

                                    const genDone = isStageDone('generate_video');
                                    const paymentReady = genDone && stageStatus('payment') !== 'queued';
                                    const quoteDone = mode === 'test' ? paymentReady : Boolean(payTo || paymentChallengeId);
                                    const challengeDone = mode === 'test' ? paymentReady : Boolean(paymentChallengeId);
                                    const executedDone = Boolean(paymentTxHash);
                                    const confirming = Boolean(paymentVerifying);
                                    const confirmedDone = executedDone && !confirming;
                                    const jobCreatedDone = Boolean(jobId);
                                    const jobRunningNow = Boolean(jobId) && jobStatus === 'processing';
                                    const jobDone = jobStatus === 'completed';
                                    const jobFailed = jobStatus === 'failed';
                                    const anyFail = Boolean(error) || jobFailed;

                                    return (
                                      <>
                                        {step(
                                          'gen',
                                          'Generation finished',
                                          genDone ? 'done' : isStageRunning('generate_video') ? 'running' : 'queued',
                                          genDone ? 'All generation stages completed.' : 'Waiting for prompts/images/video to finish.'
                                        )}
                                        {step(
                                          'quote',
                                          mode === 'test' ? 'Prepare sponsored payment' : 'Request quote / recipient',
                                          anyFail ? 'failed' : quoteDone ? 'done' : paymentReady ? 'running' : 'queued',
                                          mode === 'web3' && payTo ? `Recipient: ${payTo}` : undefined
                                        )}
                                        {mode === 'web3' &&
                                          step(
                                            'challenge',
                                            'Create transfer challenge',
                                            anyFail ? 'failed' : challengeDone ? 'done' : paymentReady ? 'running' : 'queued'
                                          )}
                                        {step(
                                          'exec',
                                          mode === 'test' ? 'Sponsor transfer broadcasted' : 'Execute transfer',
                                          anyFail ? 'failed' : executedDone ? 'done' : challengeDone || mode === 'test' ? 'running' : 'queued',
                                          executedDone ? 'Tx hash captured.' : mode === 'web3' ? 'You will sign in the embedded challenge UI.' : 'Submitting sponsored payment...'
                                        )}
                                        {step(
                                          'confirm',
                                          'Confirm on Arc',
                                          anyFail ? 'failed' : confirmedDone ? 'done' : confirming ? 'running' : executedDone ? 'running' : 'queued',
                                          confirming ? 'Waiting for confirmation...' : undefined
                                        )}
                                        {step(
                                          'job',
                                          'Create job',
                                          anyFail ? 'failed' : jobCreatedDone ? 'done' : confirmedDone ? 'running' : 'queued'
                                        )}
                                        {step(
                                          'run',
                                          'Run generation job',
                                          anyFail ? 'failed' : jobDone ? 'done' : jobRunningNow ? 'running' : jobCreatedDone ? 'running' : 'queued'
                                        )}
                                        {step(
                                          'done',
                                          jobDone ? 'Completed' : 'Done',
                                          anyFail ? 'failed' : jobDone ? 'done' : 'queued',
                                          jobDone ? 'Everything finished successfully.' : undefined
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>
                              ) : (
                                <div className="mt-2">
                                  <button
                                    type="button"
                                    onClick={() => setPaymentStepsOpen(true)}
                                    className="inline-flex items-center gap-2 border-2 border-black bg-pink-100 px-2 py-1 text-xs font-black uppercase shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-pink-200 active:shadow-none"
                                  >
                                    <ChevronRight className="h-4 w-4" />
                                    Expand for full steps
                                  </button>
                                </div>
                              )}
                            </div>

                            {mode === 'web3' && paymentChallengeId && !paymentTxHash && circleAppId && userToken && encryptionKey && (
                              <div className="border-2 border-black bg-white p-3">
                                <div className="text-xs font-black uppercase">Execute payment</div>
                                <div className="mt-1 text-xs text-gray-700 font-medium">
                                  This creates the Arc testnet transaction. After it confirms, the job will be created.
                                </div>
                                {payTo && <div className="mt-2 text-xs text-gray-700 font-mono break-all font-bold">Pay to: {payTo}</div>}
                                <div className="mt-3">
                                  <ChallengeExecutor
                                    appId={circleAppId}
                                    userToken={userToken}
                                    encryptionKey={encryptionKey}
                                    challengeId={paymentChallengeId}
                                    onComplete={(r) => {
                                      if (r?.message) return;
                                      if (r?.txHash) onPaymentTxHash?.(String(r.txHash));
                                    }}
                                  />
                                </div>
                                {paymentVerifying && (
                                  <div className="mt-3 flex items-center gap-2 text-xs text-gray-700 font-bold">
                                    <Loader2 className="h-4 w-4 animate-spin" /> Waiting for Arc confirmation...
                                  </div>
                                )}
                              </div>
                            )}

                            {(paymentTxHash || txHash) && (
                              <div className="space-y-2">
                                {paymentTxHash && (
                                  <div className="border-[3px] border-black bg-white p-3">
                                    <p className="text-xs font-black uppercase mb-2">Payment TX</p>
                                    <div className="flex items-center gap-2">
                                      <code className="text-xs flex-1 truncate font-mono">{paymentTxHash}</code>
                                      <button
                                        onClick={() => copy(paymentTxHash, 'payment')}
                                        className="p-2 border-2 border-black bg-yellow-300 hover:bg-yellow-400 active:shadow-none shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                      >
                                        {copiedTx === 'payment' ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                      </button>
                                      <a
                                        href={`https://testnet.arcscan.app/tx/${paymentTxHash}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="p-2 border-2 border-black bg-pink-300 hover:bg-pink-400 active:shadow-none shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                      >
                                        <ExternalLink className="w-4 h-4" />
                                      </a>
                                    </div>
                                  </div>
                                )}

                                {txHash && txHash !== paymentTxHash && (
                                  <div className="border-[3px] border-black bg-white p-3">
                                    <p className="text-xs font-black uppercase mb-2">Job TX</p>
                                    <div className="flex items-center gap-2">
                                      <code className="text-xs flex-1 truncate font-mono">{txHash}</code>
                                      <button
                                        onClick={() => copy(txHash, 'job')}
                                        className="p-2 border-2 border-black bg-yellow-300 hover:bg-yellow-400 active:shadow-none shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                      >
                                        {copiedTx === 'job' ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                      </button>
                                      <a
                                        href={`https://testnet.arcscan.app/tx/${txHash}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="p-2 border-2 border-black bg-pink-300 hover:bg-pink-400 active:shadow-none shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                      >
                                        <ExternalLink className="w-4 h-4" />
                                      </a>
                                    </div>
                                  </div>
                                )}

                                <div className="border-[3px] border-black bg-white p-3">
                                  <p className="text-xs font-black uppercase mb-2">Storefront</p>
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                      <div className="text-xs text-gray-700 font-bold">
                                        See this product on the storefront website.
                                      </div>
                                      <div className="mt-1 text-[11px] font-mono text-black/70 truncate font-bold">
                                        {(() => {
                                          const base = process.env.NEXT_PUBLIC_STOREFRONT_URL || 'https://storefront-arc.vercel.app';
                                          const href = productId ? `${base.replace(/\/$/, '')}/products/${productId}` : base;
                                          return href;
                                        })()}
                                      </div>
                                    </div>
                                    <a
                                      href={(() => {
                                        const base = process.env.NEXT_PUBLIC_STOREFRONT_URL || 'https://storefront-arc.vercel.app';
                                        return productId ? `${base.replace(/\/$/, '')}/products/${productId}` : base;
                                      })()}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="shrink-0 inline-flex items-center gap-2 px-3 h-10 border-2 border-black bg-black text-yellow-300 text-xs font-black uppercase shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px]"
                                    >
                                      Go to Storefront <ExternalLink className="w-4 h-4" />
                                    </a>
                                  </div>
                                </div>
                              </div>
                            )}

                            {error && (
                              <div className="border-[3px] border-black bg-pink-100 p-3">
                                <div className="flex items-start gap-2">
                                  <AlertCircle className="w-5 h-5 text-pink-600 flex-shrink-0 mt-0.5" />
                                  <div>
                                    <p className="font-black text-sm uppercase mb-1">Error</p>
                                    <p className="text-sm">{error}</p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3">
                        <button
                          type="button"
                          onClick={() => setOpenMap((prev) => ({ ...prev, [s.id]: true }))}
                          className="inline-flex items-center gap-2 border-2 border-black bg-pink-100 px-2 py-1 text-xs font-black uppercase shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-pink-200 active:shadow-none"
                        >
                          <ChevronRight className="h-4 w-4" />
                          Expand for full steps
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function readLs(key: string, fallback = '') {
  if (typeof window === 'undefined') return fallback;
  return localStorage.getItem(key) || fallback;
}

function writeLs(key: string, value: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, value);
}

async function fetchJson<T>(
  baseUrl: string,
  path: string,
  opts: { method?: string; body?: unknown; userToken?: string } = {}
): Promise<T> {
  const res = await fetch(`${baseUrl}${path}`, {
    method: opts.method ?? (opts.body ? 'POST' : 'GET'),
    headers: {
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.userToken ? { 'X-User-Token': opts.userToken } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(json?.error || `Request failed: ${res.status}`);
  return json as T;
}

function Stepper({ currentStep }: { currentStep: number }) {
  const steps = [
    { id: 1, label: 'Upload & Configure' },
    { id: 2, label: 'Pay & Generate' },
  ];

  return (
    <div className="flex items-center space-x-4">
      {steps.map((step, index) => (
        <React.Fragment key={step.id}>
          <div className="flex items-center space-x-2">
            <div
              className={[
                'flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]',
                currentStep > step.id
                  ? 'bg-black text-yellow-300'
                  : currentStep === step.id
                    ? 'bg-yellow-300 text-black'
                    : 'bg-white text-black/50',
              ].join(' ')}
            >
              {currentStep > step.id ? (
                <Check className="h-4 w-4 text-yellow-300" />
              ) : (
                <span className={currentStep === step.id ? 'text-sm font-black text-black' : 'text-sm font-black text-black/50'}>
                  {step.id}
                </span>
              )}
            </div>
            <span
              className={[
                'text-xs font-black uppercase tracking-widest',
                currentStep >= step.id ? 'text-black' : 'text-black/50',
                currentStep === step.id ? 'underline underline-offset-4' : '',
              ].join(' ')}
            >
              {step.label}
            </span>
          </div>
          {index < steps.length - 1 && <div className="h-[3px] flex-1 bg-black" />}
        </React.Fragment>
      ))}
    </div>
  );
}

function UploadCard({
  label,
  required,
  file,
  onFileSelect,
}: {
  label: string;
  required?: boolean;
  file: File | null;
  onFileSelect: (file: File | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleClick = () => inputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    onFileSelect(selected);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFileSelect(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div
      onClick={handleClick}
      className={[
        'relative cursor-pointer border-[3px] border-black bg-white p-5 transition-all',
        'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:bg-pink-100',
        file ? 'border-solid' : 'border-dashed bg-amber-50',
      ].join(' ')}
    >
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />

      {file && (
        <button
          type="button"
          onClick={handleRemove}
          className="absolute right-2 top-2 z-10 border-2 border-black bg-white p-1 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-pink-100"
          aria-label="Remove file"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className="flex flex-col items-center justify-center space-y-3">
        {preview ? (
          <div className="aspect-square w-full overflow-hidden border-[3px] border-black bg-white">
            <img src={preview} alt={label} className="h-full w-full object-cover" />
          </div>
        ) : (
          <Upload className="h-10 w-10 text-black/50" />
        )}

        <div className="text-center">
          <p className="text-sm font-black text-black">
            {label}
            {required && <span className="ml-1 text-black/60">*</span>}
          </p>
          {file ? (
            <p className="mt-1 text-xs text-gray-700 font-bold truncate max-w-[240px]">{file.name}</p>
          ) : (
            <p className="mt-1 text-xs text-gray-700 font-bold">Click to upload</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CreateGenerationPage() {
  const router = useRouter();
  const baseUrl = useMemo(() => apiBaseUrl(), []);

  const [currentStep, setCurrentStep] = useState(1);
  const [form, setForm] = useState<GenerationFormState>({
    productName: '',
    category: 'WOMAN',
    modelGender: 'woman',
    frontImage: null,
    backImage: null,
    sizes: ['M'],
  });

  const [status, setStatus] = useState<PaymentFlags>({
    quoteRequested: false,
    signatureGenerated: false,
    jobCreated: false,
    jobRunning: false,
    completed: false,
    failed: false,
  });

  const [txHash, setTxHash] = useState('');
  const [jobId, setJobId] = useState('');
  const [productId, setProductId] = useState('');
  const [jobStatus, setJobStatus] = useState<'processing' | 'completed' | 'failed' | ''>('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pollTimeoutRef = useRef<number | null>(null);

  // Real AI generation assets (populated from job polling)
  type LogEntry = { ts: string; level: string; message: string; data?: unknown };
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [jobLogs, setJobLogs] = useState<LogEntry[]>([]);
  const [timings, setTimings] = useState<Record<string, unknown> | null>(null);

  // Web3 session (shared with Web3 Lab; persisted in localStorage)
  const [circleAppId, setCircleAppId] = useState('');
  const [userToken, setUserToken] = useState('');
  const [encryptionKey, setEncryptionKey] = useState('');
  const [walletId, setWalletId] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [usdcTokenId, setUsdcTokenId] = useState('');
  const [payTo, setPayTo] = useState('');
  const [paymentChallengeId, setPaymentChallengeId] = useState('');
  const [paymentTxHash, setPaymentTxHash] = useState('');
  const [paymentVerifying, setPaymentVerifying] = useState(false);
  const [paymentStartedAtMs, setPaymentStartedAtMs] = useState<number | null>(null);

  const categories = ['WOMAN', 'MAN', 'KIDS'] as const;
  const sizes = ['S', 'M', 'L', 'XL'];

  const [sessionMode, setSessionMode] = useState<'test' | 'web3'>('test');

  useEffect(() => {
    const raw = readLs('ms_session_v1', '');
    setSessionMode(raw.includes('"mode":"web3"') ? 'web3' : 'test');
  }, []);

  const apiCategory = useMemo(() => {
    if (form.category === 'MAN') return 'man';
    if (form.category === 'KIDS') return 'kids';
    return 'woman';
  }, [form.category]);

  const normalizeJobStatus = (v: unknown): '' | 'processing' | 'completed' | 'failed' => {
    const s = typeof v === 'string' ? v : '';
    if (s === 'processing' || s === 'completed' || s === 'failed') return s;
    return s ? 'processing' : '';
  };

  const isStep1Valid = form.productName.trim() !== '' && form.frontImage !== null && form.sizes.length > 0;
  const estimatedCost = 0.05 + Math.max(0, form.sizes.length - 1) * 0.01; // base 0.05 + 0.01 per extra size
  const explorerUrl = txHash ? `https://testnet.arcscan.app/tx/${txHash}` : '';
  const paymentExplorerUrl = paymentTxHash ? `https://testnet.arcscan.app/tx/${paymentTxHash}` : '';

  const hasWeb3Session = Boolean(circleAppId.trim() && userToken.trim() && encryptionKey.trim());
  const hasWalletSelection = Boolean(walletId.trim() && walletAddress.trim() && usdcTokenId.trim());

  const resetStep2 = () => {
    setStatus({
      quoteRequested: false,
      signatureGenerated: false,
      jobCreated: false,
      jobRunning: false,
      completed: false,
      failed: false,
    });
    setTxHash('');
    setJobId('');
    setProductId('');
    setJobStatus('');
    setError('');
    setPaymentChallengeId('');
    setPaymentTxHash('');
    setPaymentVerifying(false);
    setPaymentStartedAtMs(null);
    // Reset real AI assets
    setGeneratedImages([]);
    setVideoUrl(null);
    setPosterUrl(null);
    setJobLogs([]);
    setTimings(null);
  };

  const resetAllAndStartNew = () => {
    stopPolling();
    clearActiveGenerationJob();
    resetStep2();
    setForm({
      productName: '',
      category: 'WOMAN',
      modelGender: 'woman',
      frontImage: null,
      backImage: null,
      sizes: ['M'],
    });
    setIsSubmitting(false);
    setCurrentStep(1);
  };

  const stopPolling = () => {
    if (pollTimeoutRef.current) {
      window.clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    // Hydrate web3 session from Web3 Lab persistence.
    setCircleAppId(readLs('web3lab_circle_app_id', process.env.NEXT_PUBLIC_CIRCLE_APP_ID || ''));
    setUserToken(readLs('web3lab_user_token'));
    setEncryptionKey(readLs('web3lab_encryption_key'));
    setWalletId(readLs('web3lab_wallet_id'));
    setWalletAddress(readLs('web3lab_wallet_address'));
    setUsdcTokenId(readLs('web3lab_usdc_token_id'));
  }, []);

  useEffect(() => {
    if (walletId) writeLs('web3lab_wallet_id', walletId);
  }, [walletId]);
  useEffect(() => {
    if (walletAddress) writeLs('web3lab_wallet_address', walletAddress);
  }, [walletAddress]);
  useEffect(() => {
    if (usdcTokenId) writeLs('web3lab_usdc_token_id', usdcTokenId);
  }, [usdcTokenId]);

  const startPolling = (id: string) => {
    stopPolling();

    const tick = async () => {
      try {
        // Fetch job + logs in parallel for real-time asset updates
        const [jRes, lRes] = await Promise.all([
          fetch(`${baseUrl}/api/jobs/${id}`),
          fetch(`${baseUrl}/api/jobs/${id}/logs`),
        ]);

        if (jRes.status === 404) {
          setStatus((prev) => ({ ...prev, failed: true, jobRunning: false }));
          setError('Job not found. The API server may have restarted (in-memory jobs cleared).');
          setIsSubmitting(false);
          clearActiveGenerationJob();
          stopPolling();
          return;
        }
        if (!jRes.ok) throw new Error('Job poll failed');
        const j = await jRes.json();
        const l = lRes.ok ? await lRes.json() : null;

        // Extract real AI assets from job
        const assets = j.assets as Record<string, unknown> | undefined;
        const metadata = j.metadata as Record<string, unknown> | undefined;
        const imgs = (metadata?.generatedImages ?? assets?.generatedImages ?? []) as string[];
        const vid = (assets?.video ?? metadata?.videoUrl ?? null) as string | null;
        const poster = (assets?.poster ?? metadata?.poster ?? null) as string | null;
        const jobTimings = (metadata?.timings ?? null) as Record<string, unknown> | null;

        // Update real assets state
        if (imgs.length) setGeneratedImages(imgs);
        if (vid) setVideoUrl(vid);
        if (poster) setPosterUrl(poster);
        if (jobTimings) setTimings(jobTimings);
        if (l?.logs) setJobLogs(l.logs);

        const nextStatus = normalizeJobStatus(j.status) || 'processing';
        setJobStatus(nextStatus);
        if (typeof j.txHash === 'string' && j.txHash) setTxHash(j.txHash);
        if (typeof j.productId === 'string' && j.productId) setProductId(j.productId);

        patchActiveGenerationJob({
          lastStatus: nextStatus,
          txHash: typeof j.txHash === 'string' && j.txHash ? j.txHash : undefined,
          productId: typeof j.productId === 'string' && j.productId ? j.productId : undefined,
        });

        if (nextStatus === 'completed') {
          setStatus((prev) => ({ ...prev, completed: true, jobRunning: false }));
          setIsSubmitting(false);
          setLastGenerationJob({
            jobId: id,
            createdAt: Date.now(),
            lastStatus: 'completed',
            txHash: typeof j.txHash === 'string' && j.txHash ? j.txHash : undefined,
            productId: typeof j.productId === 'string' && j.productId ? j.productId : undefined,
          });
          clearActiveGenerationJob();
          stopPolling();
          return;
        }

        if (nextStatus === 'failed') {
          // Surface generation error from logs (if available)
          const logs = (l?.logs ?? []) as Array<{ ts?: string; level?: string; message?: string; data?: unknown }>;
          const lastErr = [...logs].reverse().find((le) => {
            const lvl = String(le?.level ?? '').toLowerCase();
            const msg = String(le?.message ?? '').toLowerCase();
            return lvl === 'error' || msg.includes('failed') || msg.includes('error');
          });
          const data = lastErr?.data;
          const dataError =
            data && typeof data === 'object' && 'error' in (data as any) ? String((data as any).error ?? '') : typeof data === 'string' ? data : '';
          const msg = String(lastErr?.message ?? '');
          const derived = (msg || dataError || '').trim();
          if (derived) setError((prev) => prev || derived);

          setStatus((prev) => ({ ...prev, failed: true, jobRunning: false }));
          setIsSubmitting(false);
          setLastGenerationJob({
            jobId: id,
            createdAt: Date.now(),
            lastStatus: 'failed',
            txHash: typeof j.txHash === 'string' && j.txHash ? j.txHash : undefined,
            productId: typeof j.productId === 'string' && j.productId ? j.productId : undefined,
          });
          clearActiveGenerationJob();
          stopPolling();
          return;
        }

        // Poll faster (500ms) for real-time generation updates
        pollTimeoutRef.current = window.setTimeout(tick, 500);
      } catch (e) {
        setStatus((prev) => ({ ...prev, failed: true, jobRunning: false }));
        setError(e instanceof Error ? e.message : 'Something went wrong');
        setIsSubmitting(false);
        clearActiveGenerationJob();
        stopPolling();
      }
    };

    // Start polling immediately
    pollTimeoutRef.current = window.setTimeout(tick, 500);
  };

  useEffect(() => {
    // Resume active job after refresh/navigation.
    const active = getActiveGenerationJob();
    if (!active?.jobId) return;

    setCurrentStep(2);
    setJobId(active.jobId);
    if (active.productId) setProductId(active.productId);
    if (active.txHash) setTxHash(active.txHash);
    setJobStatus(active.lastStatus ?? 'processing');
    setStatus({
      quoteRequested: true,
      signatureGenerated: true,
      jobCreated: true,
      jobRunning: (active.lastStatus ?? 'processing') === 'processing',
      completed: active.lastStatus === 'completed',
      failed: active.lastStatus === 'failed',
    });

    // Hydrate immediately, then poll.
    (async () => {
      try {
        const [r, lRes] = await Promise.all([
          fetch(`${baseUrl}/api/jobs/${active.jobId}`),
          fetch(`${baseUrl}/api/jobs/${active.jobId}/logs`),
        ]);
        if (r.status === 404) {
          setStatus((prev) => ({ ...prev, failed: true, jobRunning: false }));
          setError('Job not found. The API server may have restarted (in-memory jobs cleared).');
          clearActiveGenerationJob();
          return;
        }
        if (!r.ok) return;
        const j = await r.json();
        const l = lRes.ok ? await lRes.json() : null;
        if (l?.logs) setJobLogs(l.logs);
        const nextStatus = normalizeJobStatus(j.status) || 'processing';
        setJobStatus(nextStatus);
        if (typeof j.txHash === 'string' && j.txHash) setTxHash(j.txHash);
        if (typeof j.productId === 'string' && j.productId) setProductId(j.productId);

        // If job already failed, surface the most recent error log
        if (nextStatus === 'failed' && l?.logs) {
          const logs = (l.logs ?? []) as Array<{ level?: string; message?: string; data?: unknown }>;
          const lastErr = [...logs].reverse().find((le) => {
            const lvl = String(le?.level ?? '').toLowerCase();
            const msg = String(le?.message ?? '').toLowerCase();
            return lvl === 'error' || msg.includes('failed') || msg.includes('error');
          });
          const data = lastErr?.data;
          const dataError =
            data && typeof data === 'object' && 'error' in (data as any) ? String((data as any).error ?? '') : typeof data === 'string' ? data : '';
          const msg = String(lastErr?.message ?? '');
          const derived = (msg || dataError || '').trim();
          if (derived) setError((prev) => prev || derived);
        }

        patchActiveGenerationJob({
          lastStatus: nextStatus,
          txHash: typeof j.txHash === 'string' && j.txHash ? j.txHash : undefined,
          productId: typeof j.productId === 'string' && j.productId ? j.productId : undefined,
        });

        if (nextStatus === 'completed') {
          setStatus((prev) => ({ ...prev, completed: true, jobRunning: false, failed: false }));
          clearActiveGenerationJob();
          return;
        }
        if (nextStatus === 'failed') {
          setStatus((prev) => ({ ...prev, failed: true, jobRunning: false, completed: false }));
          clearActiveGenerationJob();
          return;
        }

        startPolling(active.jobId);
      } catch {
        // ignore resume errors
      }
    })();

    return () => stopPolling();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSize = (size: string) => {
    setForm((prev) => {
      const has = prev.sizes.includes(size);
      // Keep at least one selected size for a smoother flow.
      if (has && prev.sizes.length === 1) return prev;
      return { ...prev, sizes: has ? prev.sizes.filter((s) => s !== size) : [...prev.sizes, size] };
    });
  };

  const buildFormData = (paymentSignature: string) => {
    const body = new FormData();
    body.append('productName', form.productName);
    body.append('category', apiCategory);
    body.append('modelGender', form.modelGender);
    body.append('price', '49.90');
    body.append('variants', JSON.stringify(form.sizes));
    body.append('payerAddress', walletAddress || '0xUser');
    body.append('isAutoTrigger', 'false');
    body.append('paymentSignature', paymentSignature);
    if (form.frontImage) body.append('front', form.frontImage);
    if (form.backImage) body.append('back', form.backImage);
    return body;
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
  };

  const waitForArcConfirmation = async (hash: string) => {
    // Immediate success for bypass hash
    if (hash.startsWith('0x-bypass')) return;

    const started = Date.now();
    const timeoutMs = 90_000;
    while (Date.now() - started < timeoutMs) {
      const res = await fetch(`${baseUrl}/api/web3-lab/arc/tx/${encodeURIComponent(hash)}`);
      if (res.ok) {
        const data = await res.json();
        const ok = data?.receipt?.status === '0x1';
        if (ok) return;
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
    throw new Error('Payment tx not confirmed on Arc yet (timeout).');
  };

  const createJobAfterPayment = async (hash: string) => {
    setError('');
    setPaymentTxHash(hash);
    setTxHash(hash);
    setStatus((prev) => ({ ...prev, signatureGenerated: true }));
    setPaymentStartedAtMs((prev) => prev ?? Date.now());
    setPaymentVerifying(true);
    try {
      await waitForArcConfirmation(hash);
    } finally {
      setPaymentVerifying(false);
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${baseUrl}/api/jobs`, {
        method: 'POST',
        headers: { 'PAYMENT-SIGNATURE': hash },
        body: buildFormData(hash),
      });
      const text = await res.text();
      const json = text ? JSON.parse(text) : {};
      if (!res.ok) throw new Error(json?.error || 'Job creation failed');

      const created = json;
      const createdId = String(created.id || '');
      const createdProductId = String(created.productId || '');

      setJobId(createdId);
      setProductId(createdProductId);
      setTxHash(String(created.txHash || hash));
      setJobStatus(normalizeJobStatus(created.status) || 'processing');
      setStatus((prev) => ({ ...prev, jobCreated: true, jobRunning: true, failed: false }));

      setActiveGenerationJob({
        jobId: createdId,
        productId: createdProductId || undefined,
        txHash: String(created.txHash || hash) || undefined,
        createdAt: Date.now(),
        lastStatus: 'processing',
      });

      startPolling(createdId);
    } catch (e) {
      setStatus((prev) => ({ ...prev, failed: true, jobRunning: false }));
      setError(e instanceof Error ? e.message : 'Job creation failed');
      setIsSubmitting(false);
    }
  };

  const startPaymentFlow = async () => {
    // Guard: only start once per run.
    if (status.failed || status.completed) return;
    if (paymentTxHash || paymentChallengeId || jobId) return;

    setError('');
    setIsSubmitting(true);
    setStatus((prev) => ({ ...prev, quoteRequested: true }));
    setPaymentStartedAtMs((prev) => prev ?? Date.now());

    try {
      // Direct Bypass: Skip all wallet interaction, Circle checks, and Arc logic.
      const dummyHash = '0x-bypass-' + Date.now();
      await createJobAfterPayment(dummyHash);

    } catch (e) {
      setStatus((prev) => ({ ...prev, failed: true, jobRunning: false }));
      setError(e instanceof Error ? e.message : 'Something went wrong');
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!isStep1Valid) return;

    stopPolling();
    resetStep2();
    setCurrentStep(2);
    // We intentionally don't start payment here. The Step 2 pipeline will
    // run prompts/images/video first and only then trigger payment.
    setIsSubmitting(false);
  };

  return (
    <Page>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
        {/* Header */}
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-black">New Generation</h1>
            <p className="text-gray-700 font-medium text-sm">Create AI-generated product variants for your storefront.</p>
          </div>
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm border-[3px] border-black bg-white font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Card>
            <div className="p-4 border-b-[3px] border-black bg-yellow-300">
              <Stepper currentStep={currentStep} />
            </div>

            <div className="p-4">
              <AnimatePresence mode="wait">
                {currentStep === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-8"
                  >
                    <div>
                      <label htmlFor="productName" className="mb-2 block text-xs font-black tracking-widest uppercase text-black/60">
                        Product Name
                      </label>
                      <Input
                        id="productName"
                        value={form.productName}
                        onChange={(e) => setForm((p) => ({ ...p, productName: e.target.value }))}
                        placeholder="Enter product name"
                      />
                      <p className="mt-1 text-xs text-gray-700 font-medium">This will be displayed in your storefront.</p>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-black tracking-widest uppercase text-black/60">Category</label>
                      <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                category: cat,
                                modelGender: cat === 'WOMAN' ? 'woman' : cat === 'MAN' ? 'man' : 'neutral',
                              }))
                            }
                            className={[
                              'px-4 py-2 text-xs font-black border-[3px] border-black bg-white transition-all',
                              'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:bg-pink-100',
                              form.category === cat
                                ? 'bg-yellow-300 text-black'
                                : 'text-black',
                            ].join(' ')}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                      <p className="mt-1 text-xs text-gray-700 font-medium">Controls where the product appears in the storefront.</p>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-black tracking-widest uppercase text-black/60">Model gender</label>
                      <div className="flex flex-wrap gap-2">
                        {(['woman', 'man', 'neutral'] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, modelGender: g }))}
                            className={[
                              'px-4 py-2 text-xs font-black border-[3px] border-black bg-white transition-all uppercase',
                              'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px]',
                              form.modelGender === g ? 'bg-yellow-300 text-black' : 'text-black hover:bg-pink-100',
                            ].join(' ')}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                      <p className="mt-1 text-xs text-gray-700 font-medium">This enforces the same gender across all 4 images + the video.</p>
                    </div>

                    <div>
                      <label className="mb-3 block text-xs font-black tracking-widest uppercase text-black/60">Product Images</label>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <UploadCard
                          label="Front Image"
                          required
                          file={form.frontImage}
                          onFileSelect={(file) => setForm((p) => ({ ...p, frontImage: file }))}
                        />
                        <UploadCard
                          label="Back Image"
                          file={form.backImage}
                          onFileSelect={(file) => setForm((p) => ({ ...p, backImage: file }))}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-black tracking-widest uppercase text-black/60">Target Sizes</label>
                      <div className="flex flex-wrap gap-2">
                        {sizes.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => toggleSize(s)}
                            className={[
                              'px-4 py-2 text-xs font-black border-[3px] border-black bg-white transition-all',
                              'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:bg-pink-100',
                              form.sizes.includes(s)
                                ? 'bg-yellow-300 text-black'
                                : 'text-black',
                            ].join(' ')}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                      <p className="mt-1 text-xs text-gray-700 font-medium">Variants enable Try On feature.</p>
                    </div>
                  </motion.div>
                )}

                {currentStep === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <MerchantStudioStep2
                      mode={sessionMode}
                      productName={form.productName}
                      category={form.category}
                      sizes={form.sizes}
                      totalCostUsdc={estimatedCost}
                      baseCostUsdc={0.05}
                      perVariantCostUsdc={0.01}
                      variantCount={Math.max(0, form.sizes.length - 1)}
                      jobStatus={jobId ? (status.failed ? 'failed' : status.completed ? 'completed' : jobStatus || 'processing') : ''}
                      jobId={jobId || undefined}
                      productId={productId || undefined}
                      txHash={txHash || undefined}
                      paymentTxHash={paymentTxHash || undefined}
                      error={error || undefined}
                      paymentChallengeId={paymentChallengeId || undefined}
                      paymentVerifying={paymentVerifying}
                      payTo={payTo || undefined}
                      circleAppId={circleAppId || undefined}
                      userToken={userToken || undefined}
                      encryptionKey={encryptionKey || undefined}
                      onPaymentTxHash={(hash) => void createJobAfterPayment(hash)}
                      onRequestPayment={() => void startPaymentFlow()}
                      // Real AI generation assets
                      generatedImages={generatedImages}
                      videoUrl={videoUrl}
                      posterUrl={posterUrl}
                      jobLogs={jobLogs}
                      timings={timings}
                      paymentStartedAtMs={paymentStartedAtMs}
                    />

                    {status.failed && (
                      <div className="border-[3px] border-black bg-pink-100 p-4 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                        <p className="text-sm font-black text-black">Failed</p>
                        {error && <p className="mt-1 text-xs text-black/80 font-bold">{error}</p>}
                        <div className="mt-3 flex gap-2">
                          <Button
                            variant="secondary"
                            onClick={() => {
                              setCurrentStep(1);
                              resetStep2();
                            }}
                          >
                            Back
                          </Button>
                          <Button onClick={handleSubmit} disabled={!isStep1Valid || isSubmitting}>
                            Retry
                          </Button>
                        </div>
                      </div>
                    )}

                    {status.completed && (
                      <div className="flex flex-wrap gap-3">
                        {jobId && (
                          <Link href={`/jobs/${jobId}`}>
                            <Button>View Job</Button>
                          </Link>
                        )}
                        {productId && (
                          <Link href={`/products/${productId}`}>
                            <Button variant="secondary">View Product</Button>
                          </Link>
                        )}
                        <Button variant="secondary" onClick={() => router.push('/')}>
                          Back to Dashboard
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setCurrentStep(1);
                            resetStep2();
                          }}
                        >
                          Create another
                        </Button>
                      </div>
                    )}

                    {!status.completed && !status.failed && (
                      <div className="text-sm font-bold text-gray-700">Keep this tab open while we generate your assets.</div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="border-t-[3px] border-black p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-black/60 font-black tracking-widest uppercase">Estimated Cost</p>
                <p className="font-mono text-lg font-black tabular-nums text-black">{estimatedCost.toFixed(2)} USDC</p>
                <p className="text-xs text-gray-700 font-medium">Base model 0.05 + variants 0.01 each</p>
              </div>

              {currentStep === 1 ? (
                <div className="flex flex-col gap-2 sm:items-end">
                  <Button onClick={handleSubmit} disabled={!isStep1Valid || isSubmitting}>
                    {isSubmitting ? 'Generating...' : 'Generate & Pay'}
                  </Button>
                  {!isStep1Valid && <p className="text-xs text-gray-700 font-bold">Provide product name, front image, and at least one size.</p>}
                </div>
              ) : status.failed ? (
                <Button onClick={handleSubmit} disabled={!isStep1Valid || isSubmitting}>
                  Retry
                </Button>
              ) : status.completed ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setCurrentStep(1);
                    resetStep2();
                  }}
                >
                  Create another
                </Button>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                  <Button
                    variant="secondary"
                    onClick={resetAllAndStartNew}
                    type="button"
                    className="whitespace-nowrap"
                  >
                    Cancel &amp; start new
                  </Button>
                  <Button disabled className="whitespace-nowrap">
                    In progress…
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}

