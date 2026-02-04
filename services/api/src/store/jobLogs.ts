export type JobLogLevel = 'debug' | 'info' | 'warn' | 'error';

export type JobLogEntry = {
  ts: string;
  level: JobLogLevel;
  message: string;
  data?: any;
};

const logsByJobId = new Map<string, JobLogEntry[]>();

async function tryPersist(jobId: string, entry: JobLogEntry) {
  try {
    // Lazy import to avoid forcing Supabase env for local-only usage.
    const mod = await import('../services/jobLogsRepo');
    await mod.JobLogsRepo.append(jobId, entry);
  } catch {
    // ignore (best-effort)
  }
}

export function initJobLogs(jobId: string) {
  if (!logsByJobId.has(jobId)) logsByJobId.set(jobId, []);
}

export function appendJobLog(jobId: string, level: JobLogLevel, message: string, data?: any) {
  initJobLogs(jobId);
  const entry: JobLogEntry = { ts: new Date().toISOString(), level, message, data };
  logsByJobId.get(jobId)!.push(entry);
  void tryPersist(jobId, entry);

  // Also log to console for backend debugging
  const prefix = `[job:${jobId}]`;
  if (level === 'error') console.error(prefix, message, data ?? '');
  else if (level === 'warn') console.warn(prefix, message, data ?? '');
  else console.log(prefix, message, data ?? '');
}

export function getJobLogs(jobId: string): JobLogEntry[] {
  return logsByJobId.get(jobId) ?? [];
}

