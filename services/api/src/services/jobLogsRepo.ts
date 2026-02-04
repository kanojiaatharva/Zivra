import { getSupabaseClient } from './supabaseClient';
import type { JobLogEntry, JobLogLevel } from '../store/jobLogs';

type DbJobLogRow = {
  ts: string;
  level: string;
  message: string;
  data: any;
};

function dbToLog(row: DbJobLogRow): JobLogEntry {
  return {
    ts: row.ts,
    level: row.level as JobLogLevel,
    message: row.message,
    data: row.data ?? undefined,
  };
}

export class JobLogsRepo {
  static async append(jobId: string, entry: JobLogEntry): Promise<void> {
    const sb = getSupabaseClient();
    const payload = {
      job_id: jobId,
      level: entry.level,
      message: entry.message,
      data: entry.data ?? null,
      ts: entry.ts,
    };
    const { error } = await sb.from('job_logs').insert(payload);
    if (error) throw new Error(`Supabase insert job_log failed: ${error.message}`);
  }

  static async list(jobId: string): Promise<JobLogEntry[]> {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('job_logs')
      .select('ts,level,message,data')
      .eq('job_id', jobId)
      .order('ts', { ascending: true })
      .limit(500);
    if (error) throw new Error(`Supabase list job_logs failed: ${error.message}`);
    return (data ?? []).map((r: any) => dbToLog(r));
  }
}

