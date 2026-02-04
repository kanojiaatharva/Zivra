'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { apiGet } from '../../lib/api';
import { AlertCircle, ArrowLeft, CheckCircle, Clock, FileText } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button, Card, CardBody, CardHeader, Page } from '../../components/ui';
import { clearActiveGenerationJob, getActiveGenerationJob } from '../../lib/jobTracking';

const statusConfig: Record<
  'processing' | 'completed' | 'failed',
  { label: string; icon: React.ComponentType<{ className?: string }>; className: string }
> = {
  processing: { label: 'Processing', icon: Clock, className: 'bg-yellow-400 text-black' },
  completed: { label: 'Completed', icon: CheckCircle, className: 'bg-blue-400 text-black' },
  failed: { label: 'Failed', icon: AlertCircle, className: 'bg-red-400 text-black' },
};

export default function JobDetails() {
  const params = useParams();
  const id = params?.id as string;

  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<any>(`/api/jobs/${id}`).then((data) => {
      if (!cancelled) setJob(data);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    // Poll job status every 5s while processing.
    let cancelled = false;

    const tick = async () => {
      try {
        const data = await apiGet<any>(`/api/jobs/${id}`);
        if (cancelled) return;
        setJob(data);

        const st = data?.status ?? 'processing';
        if (st === 'completed' || st === 'failed') {
          // If this is the active job, clear it.
          const active = getActiveGenerationJob();
          if (active?.jobId === id) clearActiveGenerationJob();
          setLoading(false);
          return;
        }
      } catch {
        // ignore
      }
      if (!cancelled) window.setTimeout(tick, 5000);
    };

    tick().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      try {
        const data = await apiGet<any>(`/api/jobs/${id}/logs`);
        if (!cancelled) setLogs(data.logs || []);
      } catch {
        // ignore
      }
      if (!cancelled) setTimeout(tick, 1500);
    };
    tick();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const rawStatus = String(job?.status ?? '');
  const status: keyof typeof statusConfig =
    rawStatus === 'completed' || rawStatus === 'failed' || rawStatus === 'processing' ? rawStatus : 'processing';
  const explorerUrl = job?.txHash ? `https://testnet.arcscan.app/tx/${job.txHash}` : '';
  const statusCfg = statusConfig[status];
  const StatusIcon = statusCfg.icon;

  return (
    <Page>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-black">{`Job #${id.split('_')[1] || id}`}</h1>
            <p className="text-gray-700 font-medium text-sm">{job?.createdAt ? new Date(job.createdAt).toLocaleString() : '—'}</p>
          </div>
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]',
                statusCfg.className
              )}
            >
              <StatusIcon className="size-3" />
              {statusCfg.label}
            </div>
            <Link href="/jobs">
              <Button variant="secondary">
                <ArrowLeft size={16} /> Back
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Media Preview */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="overflow-hidden">
            <CardHeader title="AI Media Preview" subtitle="Video output (if available)." />
            <CardBody className="p-0">
              <div className="aspect-video bg-amber-50 relative flex items-center justify-center border-t-[3px] border-black">
              {job?.assets?.video ? (
                <video
                  src={job.assets.video}
                  className="absolute inset-0 w-full h-full object-cover"
                  controls
                  playsInline
                />
              ) : (
                <div className="text-gray-700 font-bold text-sm">{loading ? 'Loading job...' : 'Video pending...'}</div>
              )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Generated Outputs" subtitle="Artifacts produced by the job." />
            <CardBody className="space-y-3">
              <div className="flex items-center justify-between p-3 border-[3px] border-black transition-colors bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:bg-pink-100">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-white border-[3px] border-black flex items-center justify-center text-black font-black text-xs shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    MP4
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-black">ai_video.mp4</div>
                    <div className="text-xs text-gray-700 font-bold">{job?.assets?.video ? 'Ready' : 'Pending'}</div>
                  </div>
                </div>
                {job?.assets?.video ? (
                  <a
                    className="text-black hover:underline text-sm font-bold"
                    href={job.assets.video}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open
                  </a>
                ) : (
                  <span className="text-gray-700 font-bold text-sm">—</span>
                )}
              </div>

              <div className="p-3 border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                <div className="text-sm font-black text-black mb-2">AI Images</div>
                <div className="grid grid-cols-3 gap-2">
                  {(job?.metadata?.generatedImages || []).slice(0, 6).map((src: string) => (
                    <div key={src} className="aspect-[3/4] bg-amber-50 overflow-hidden border-[3px] border-black">
                      <img src={src} className="w-full h-full object-cover" alt="Generated" />
                    </div>
                  ))}
                  {(job?.metadata?.generatedImages || []).length === 0 && (
                    <div className="text-xs text-gray-700 font-bold col-span-3">Pending...</div>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Right: Receipt & Metadata */}
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader
              title="Payment Receipt"
              subtitle="Cost + transaction metadata."
              right={<FileText size={18} className="text-black/70" />}
            />
            <CardBody className="space-y-4">
              <div>
                <div className="text-xs text-black/60 uppercase tracking-widest font-black mb-1">Total Paid</div>
                <div className="text-2xl font-black text-black">
                  {job ? `${job.cost?.toFixed?.(2) ?? job.cost} ${job.currency}` : '—'}
                </div>
              </div>
              
              <div className="pt-4 border-t-[3px] border-black">
                <div className="text-xs text-black/60 font-black mb-1">Transaction Hash (Arc)</div>
                <div className="font-mono text-xs bg-white p-2 border-[3px] border-black break-all text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                  {job?.txHash ?? '—'}
                </div>
              </div>

              <div className="pt-2">
                <div className="text-xs text-black/60 font-black mb-1">Payer Wallet</div>
                <div className="font-mono text-xs text-black truncate font-bold">{job?.payerAddress ?? '—'}</div>
              </div>

              <div className="pt-4 border-t-[3px] border-black">
                {explorerUrl ? (
                  <a
                    href={explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block w-full text-center text-sm text-black hover:underline font-black"
                  >
                    Verify on Block Explorer
                  </a>
                ) : (
                  <div className="block w-full text-center text-sm text-gray-700 font-bold">No tx hash yet</div>
                )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Job Specs" subtitle="Inputs and configuration." />
            <CardBody>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-black/60 font-black">Input Files</dt>
                <dd className="text-black font-black">{job?.files?.length ?? 0} files</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-black/60 font-black">Variants</dt>
                <dd className="text-black font-black">{job?.variants?.join(', ') ?? '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-black/60 font-black">Quality</dt>
                <dd className="text-black font-black">High (4K)</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-black/60 font-black">Engine</dt>
                <dd className="text-black font-black">{job?.metadata?.engine ?? 'ArcGen'}</dd>
              </div>
            </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Live Logs" subtitle="Polling detailed execution logs." />
            <CardBody>
            <div className="max-h-72 overflow-auto border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
              {logs.length === 0 ? (
                <div className="p-3 text-sm font-bold text-gray-700">No logs yet.</div>
              ) : (
                <div className="divide-y-2 divide-black">
                  {logs.slice(-120).map((l: any, idx: number) => (
                    <div key={idx} className="p-3 text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-black/60 font-bold">{l.ts}</span>
                        <span className="px-2 py-0.5 border-2 border-black bg-yellow-300 text-black font-bold">
                          {l.level}
                        </span>
                        <span className="text-black font-bold">{l.message}</span>
                      </div>
                      {l.data !== undefined && (
                        <pre className="mt-2 whitespace-pre-wrap text-gray-700 font-bold">{JSON.stringify(l.data, null, 2)}</pre>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            </CardBody>
          </Card>
        </div>
      </div>
      </div>
    </Page>
  );
}

