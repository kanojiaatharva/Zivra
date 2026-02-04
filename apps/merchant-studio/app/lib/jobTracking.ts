export type ActiveGenerationJob = {
  jobId: string;
  productId?: string;
  txHash?: string;
  createdAt: number;
  lastStatus?: 'processing' | 'completed' | 'failed';
};

const ACTIVE_KEY = 'ms_active_generation_job';
const LAST_KEY = 'ms_last_generation_job';

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function getActiveGenerationJob(): ActiveGenerationJob | null {
  if (typeof window === 'undefined') return null;
  const parsed = safeParse<ActiveGenerationJob>(window.localStorage.getItem(ACTIVE_KEY));
  if (!parsed || typeof parsed.jobId !== 'string' || !parsed.jobId) return null;
  if (typeof parsed.createdAt !== 'number') return null;
  return parsed;
}

export function setActiveGenerationJob(job: ActiveGenerationJob) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACTIVE_KEY, JSON.stringify(job));
}

export function patchActiveGenerationJob(patch: Partial<ActiveGenerationJob>) {
  if (typeof window === 'undefined') return;
  const prev = getActiveGenerationJob();
  if (!prev) return;
  const next: ActiveGenerationJob = { ...prev, ...patch };
  window.localStorage.setItem(ACTIVE_KEY, JSON.stringify(next));
}

export function clearActiveGenerationJob() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ACTIVE_KEY);
}

export function setLastGenerationJob(job: ActiveGenerationJob) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LAST_KEY, JSON.stringify(job));
}

export function getLastGenerationJob(): ActiveGenerationJob | null {
  if (typeof window === 'undefined') return null;
  const parsed = safeParse<ActiveGenerationJob>(window.localStorage.getItem(LAST_KEY));
  if (!parsed || typeof parsed.jobId !== 'string' || !parsed.jobId) return null;
  if (typeof parsed.createdAt !== 'number') return null;
  return parsed;
}
