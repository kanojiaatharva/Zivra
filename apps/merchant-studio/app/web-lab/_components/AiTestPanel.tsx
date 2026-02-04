'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { apiBaseUrl } from '../../lib/api';
import { CheckCircle2, Circle, Image as ImageIcon, Loader2, Video, XCircle } from 'lucide-react';
import { Button, Card, CardBody, CardHeader, Input } from '../../components/ui';

type LogEntry = { ts: string; level: string; message: string; data?: unknown };

export function AiTestPanel() {
  const [productName, setProductName] = useState('Demo Shirt');
  const [modelGender, setModelGender] = useState<'woman' | 'man' | 'neutral'>('woman');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<Record<string, unknown> | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logsEndRef = useRef<HTMLDivElement>(null);
  const canRun = !!file && !!productName.trim();
  const baseUrl = useMemo(() => apiBaseUrl(), []);

  // Preview uploaded image
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Auto-scroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const start = async () => {
    if (!canRun) return;
    setError(null);
    setRunning(true);
    setJobId(null);
    setJob(null);
    setLogs([]);

    try {
      // For AI test, we still go through the real payment gate so the backend can verify + proceed.
      // Use the sponsored test payer flow to obtain a valid Arc txHash.
      const estimatedCost = 0.05; // base cost (single variant)
      const payRes = await fetch(`${baseUrl}/api/web3-lab/test-payer/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: estimatedCost.toFixed(2) }),
      });
      const payText = await payRes.text();
      const payJson = payText ? JSON.parse(payText) : {};
      if (!payRes.ok) {
        throw new Error(payJson?.error || `Payment failed (${payRes.status})`);
      }
      const paymentTxHash = String(payJson?.txHash || '');
      if (!paymentTxHash) throw new Error('Payment did not return txHash');

      const form = new FormData();
      form.append('productName', productName);
      // Must match backend allowed categories (policy gate): woman | man | kids
      form.append('category', 'woman');
      form.append('modelGender', modelGender);
      form.append('price', '49.90');
      form.append('variants', JSON.stringify(['M']));
      form.append('payerAddress', '0x1234567890abcdef');
      form.append('isAutoTrigger', 'false');
      form.append('paymentSignature', paymentTxHash);
      if (file) form.append('front', file);

      const res = await fetch(`${baseUrl}/api/jobs`, {
        method: 'POST',
        headers: { 'PAYMENT-SIGNATURE': paymentTxHash },
        body: form,
      });
      const text = await res.text();
      const json = text ? JSON.parse(text) : {};
      if (!res.ok) {
        throw new Error(json?.error || `Job creation failed (${res.status})`);
      }
      const created = json;
      setJobId(created.id);
      setJob(created);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
      setRunning(false);
    }
  };

  // Poll job + logs (fast: 500ms)
  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;

    const tick = async () => {
      try {
        const [jRes, lRes] = await Promise.all([
          fetch(`${apiBaseUrl()}/api/jobs/${jobId}`),
          fetch(`${apiBaseUrl()}/api/jobs/${jobId}/logs`),
        ]);
        if (!jRes.ok) return;
        const j = await jRes.json();
        const l = lRes.ok ? await lRes.json() : null;

        if (cancelled) return;
        setJob(j);
        if (l?.logs) setLogs(l.logs);

        if (j.status === 'completed' || j.status === 'failed') {
          setRunning(false);
          return;
        }
      } catch {
        // ignore polling errors
      }
      if (!cancelled) setTimeout(tick, 500); // faster polling
    };

    tick();
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  // Extract assets
  const assets = (job as Record<string, unknown> | null)?.assets as Record<string, unknown> | undefined;
  const metadata = (job as Record<string, unknown> | null)?.metadata as Record<string, unknown> | undefined;
  const videoUrl = assets?.video as string | undefined;
  const posterUrl = assets?.poster as string | undefined;
  const generatedImages = (metadata?.generatedImages ?? assets?.generatedImages ?? []) as string[];
  const jobStatus = (job?.status as string) ?? null;
  const timings = (metadata?.timings ?? null) as any;
  const fmtMs = (ms: unknown) => {
    const n = typeof ms === 'number' ? ms : Number(ms);
    if (!Number.isFinite(n) || n < 0) return '—';
    const s = Math.round(n / 100) / 10;
    return `${s.toFixed(1)}s`;
  };

  // Progress steps
  const steps = [
    { key: 'create', label: 'Create Job', done: !!jobId },
    { key: 'prompts', label: 'Build Prompts (GPT-5)', done: logs.some((l) => l.message.includes('Generated prompts')) },
    { key: 'images', label: 'Generate Images (Nano Banana)', done: generatedImages.length > 0 },
    { key: 'video', label: 'Generate Video (Veo 3.1-fast)', done: !!videoUrl },
    { key: 'done', label: 'Complete', done: jobStatus === 'completed' },
  ];

  return (
    <div className="space-y-4 md:space-y-5">
      <div className="space-y-1">
        <h2 className="text-xl font-black text-black">AI Pipeline Test</h2>
        <p className="text-gray-700 font-medium text-sm">Run the full generation pipeline and inspect outputs + logs.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Left: Input */}
        <div className="xl:col-span-1 space-y-6">
          <Card>
            <CardHeader title="Input" subtitle="Upload a reference image and start a job." />
            <CardBody className="space-y-5">
              <div>
                <label className="text-xs font-black tracking-widest uppercase text-black/60">Product Name</label>
                <Input
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="mt-2"
                  placeholder="e.g. Summer T-Shirt"
                />
              </div>

              <div>
                <label className="text-xs font-black tracking-widest uppercase text-black/60">Model gender</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['woman', 'man', 'neutral'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setModelGender(g)}
                      className={[
                        'h-10 border-[3px] border-black font-black text-xs uppercase tracking-widest transition-all',
                        'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px]',
                        modelGender === g ? 'bg-yellow-300 text-black' : 'bg-white text-black hover:bg-pink-100',
                      ].join(' ')}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-xs text-gray-700 font-medium">
                  Used to keep the model consistent across all 4 images + the loop video.
                </p>
              </div>

              <div>
                <label className="text-xs font-black tracking-widest uppercase text-black/60">Product Image</label>
                <div className="mt-2 border-[3px] border-dashed border-black bg-white p-4 text-center shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:bg-pink-100 transition-all">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    id="file-upload"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    {preview ? (
                      <img
                        src={preview}
                        alt="Preview"
                        className="w-full h-32 object-contain border-[3px] border-black bg-white"
                      />
                    ) : (
                      <div className="py-4">
                        <ImageIcon className="mx-auto text-black/50 mb-2" size={32} />
                        <p className="text-sm text-gray-700 font-bold">Click to upload</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {error && (
                <div className="text-sm text-black bg-pink-100 p-3 border-[3px] border-black font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                  {error}
                </div>
              )}

              <Button disabled={!canRun || running} onClick={start} className="w-full">
                {running ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Running pipeline...
                  </>
                ) : (
                  <>Run AI pipeline</>
                )}
              </Button>

              {!!jobId && (
                <div className="pt-4 border-t-[3px] border-black">
                  <h3 className="text-xs font-black tracking-widest uppercase text-black/60 mb-3">Progress</h3>
                  <div className="space-y-2">
                    {steps.map((step) => (
                      <div key={step.key} className="flex items-center gap-2 text-sm">
                        {step.done ? (
                          <CheckCircle2 className="text-black" size={16} />
                        ) : running && steps.findIndex((s) => !s.done) === steps.indexOf(step) ? (
                          <Loader2 className="text-black animate-spin" size={16} />
                        ) : (
                          <Circle className="text-black/30" size={16} />
                        )}
                        <span className={step.done ? 'text-black font-bold' : 'text-black/50 font-bold'}>{step.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!!jobId && timings && (
                <div className="pt-4 border-t-[3px] border-black">
                  <h3 className="text-xs font-black tracking-widest uppercase text-black/60 mb-3">Time taken</h3>
                  <div className="space-y-2 text-xs font-bold">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-black/60">Prompts</span>
                      <span className="font-mono text-black">{fmtMs(timings.promptsMs)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-black/60">Images (4)</span>
                      <span className="font-mono text-black">{fmtMs(timings.imagesMs)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-black/60">Poster ready</span>
                      <span className="font-mono text-black">{fmtMs(timings.posterMs)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-black/60">Video</span>
                      <span className="font-mono text-black">{fmtMs(timings.videoMs)}</span>
                    </div>
                    <div className="h-[3px] bg-black" />
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-black">Total</span>
                      <span className="font-mono text-black">{fmtMs(timings.totalMs)}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="text-xs text-black/60 font-bold">
                API: <span className="font-mono">{baseUrl}</span>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Middle: Assets */}
        <div className="xl:col-span-2 space-y-6">
          {!!jobId && (
            <div className="p-4 flex items-center gap-3 bg-white border-4 border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
              {jobStatus === 'completed' ? (
                <CheckCircle2 className="text-black" size={20} />
              ) : jobStatus === 'failed' ? (
                <XCircle className="text-black" size={20} />
              ) : (
                <Loader2 className="text-black animate-spin" size={20} />
              )}
              <div className="min-w-0">
                <div className="font-black text-black">
                  {jobStatus === 'completed' ? 'Pipeline complete' : jobStatus === 'failed' ? 'Pipeline failed' : 'Processing...'}
                </div>
                <div className="text-xs font-mono text-gray-700 font-bold truncate">{jobId}</div>
              </div>
            </div>
          )}

          <Card className="overflow-hidden">
            <CardHeader title="Generated video" subtitle="6s portrait loop (9:16)." />
            <CardBody className="p-4 bg-white flex justify-center">
              {videoUrl ? (
                <video
                  key={videoUrl}
                  src={videoUrl}
                  className="h-[480px] w-auto border-4 border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] bg-amber-50"
                  style={{ aspectRatio: '9/16' }}
                  controls
                  autoPlay
                  loop={true}
                  muted
                  playsInline
                />
              ) : (
                <div
                  className="h-[480px] bg-amber-50 border-4 border-black flex items-center justify-center shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]"
                  style={{ aspectRatio: '9/16' }}
                >
                  <div className="text-center text-gray-700 font-bold">
                    <Video size={48} className="mx-auto mb-2 opacity-60" />
                    <p className="text-sm">{running ? 'Generating portrait video...' : 'Video will appear here'}</p>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title={`Generated images (${generatedImages.length})`} subtitle="Portrait outputs (9:16)." />
            <CardBody className="p-4">
              <div className="flex justify-center gap-4 flex-wrap">
                {generatedImages.length ? (
                  generatedImages.map((url, idx) => (
                    <div key={url + idx} className="relative">
                      <img
                        src={url}
                        alt={`Generated ${idx + 1}`}
                        className="h-[400px] w-auto border-4 border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] object-contain bg-amber-50"
                        style={{ aspectRatio: '9/16' }}
                      />
                      <div className="absolute top-2 left-2 bg-yellow-300 border-2 border-black text-black text-xs px-2 py-1 font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                        #{idx + 1}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-gray-700 font-bold">{running ? 'Generating images...' : 'No images yet.'}</div>
                )}
              </div>
            </CardBody>
          </Card>

          {!!posterUrl && (
            <Card className="overflow-hidden">
              <CardHeader title="Reference / poster" subtitle="Returned by the pipeline (if available)." />
              <CardBody className="p-4 bg-white flex justify-center">
                <img
                  src={posterUrl}
                  alt="Poster"
                  className="h-[200px] w-auto border-4 border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] object-contain bg-amber-50"
                  style={{ aspectRatio: '9/16' }}
                />
              </CardBody>
            </Card>
          )}
        </div>

        {/* Right: Logs */}
        <div className="xl:col-span-1">
          <div className="bg-white border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden sticky top-8">
            <div className="p-4 bg-yellow-300 border-b-4 border-black flex items-center justify-between">
              <h2 className="font-black text-black flex items-center gap-2">
                <span className={running ? 'w-2 h-2 bg-black animate-pulse' : 'w-2 h-2 bg-black/40'} />
                LIVE LOGS
              </h2>
              <span className="text-xs text-black/70 font-mono font-bold">{logs.length} entries</span>
            </div>
            <div className="h-[600px] overflow-auto p-2 font-mono text-xs">
              {logs.length === 0 ? (
                <div className="p-4 text-gray-700 font-bold text-center">Waiting for logs...</div>
              ) : (
                <div className="space-y-1">
                  {logs.map((l, idx) => (
                    <div
                      key={idx}
                      className={
                        l.level === 'error' || l.level === 'warn'
                          ? 'p-2 bg-pink-100 border-[3px] border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                          : 'p-2 bg-white border-[3px] border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                      }
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-black/60 whitespace-nowrap font-bold">
                          {l.ts.split('T')[1]?.split('.')[0] || l.ts}
                        </span>
                        <span className="px-1.5 py-0.5 border-2 border-black text-[10px] uppercase font-black bg-yellow-300 text-black">
                          {l.level}
                        </span>
                        <span className="text-black break-all font-bold">{l.message}</span>
                      </div>
                      {l.data !== undefined && l.data !== null && (
                        <pre className="mt-1 ml-4 text-black/70 whitespace-pre-wrap break-all text-[10px] max-h-24 overflow-auto font-bold">
                          {typeof l.data === 'string' ? l.data : JSON.stringify(l.data, null, 2)}
                        </pre>
                      )}
                    </div>
                  ))}
                  <div ref={logsEndRef} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

