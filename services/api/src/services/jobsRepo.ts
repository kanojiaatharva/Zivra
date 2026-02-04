import type { Job } from '../types';
import { getSupabaseClient } from './supabaseClient';

type DbJobRow = {
  id: string;
  product_id: string;
  product_name: string;
  variants: any;
  status: string;
  cost: string | number;
  currency: string;
  tx_hash: string | null;
  triggered_by: string;
  files: any;
  assets: any;
  metadata: any;
  receipt: any;
  created_at: string;
  updated_at: string;
};

function toNumber(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : 0;
}

function dbToJob(row: DbJobRow): Job {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    variants: Array.isArray(row.variants) ? row.variants : [],
    status: row.status as any,
    cost: toNumber(row.cost),
    currency: (row.currency as any) || 'USDC',
    txHash: row.tx_hash || '',
    createdAt: row.created_at,
    files: Array.isArray(row.files) ? row.files : [],
    assets: row.assets ?? undefined,
    metadata: row.metadata ?? undefined,
    triggeredBy: (row.triggered_by as any) || 'User',
    receipt: row.receipt ?? undefined,
  };
}

export class JobsRepo {
  static async insert(job: Job): Promise<Job> {
    const sb = getSupabaseClient();
    const payload = {
      id: job.id,
      product_id: job.productId,
      product_name: job.productName,
      variants: job.variants ?? [],
      status: job.status,
      cost: job.cost,
      currency: job.currency,
      tx_hash: job.txHash || null,
      triggered_by: job.triggeredBy,
      files: job.files ?? [],
      assets: job.assets ?? null,
      metadata: job.metadata ?? null,
      receipt: job.receipt ?? null,
      created_at: job.createdAt,
      updated_at: job.createdAt,
    };
    const { data, error } = await sb.from('jobs').insert(payload).select('*').single();
    if (error) throw new Error(`Supabase insert job failed: ${error.message}`);
    return dbToJob(data as any);
  }

  static async update(jobId: string, patch: Partial<Job>): Promise<void> {
    const sb = getSupabaseClient();
    const payload: any = { updated_at: new Date().toISOString() };
    if (patch.status) payload.status = patch.status;
    if (patch.txHash !== undefined) payload.tx_hash = patch.txHash || null;
    if (patch.files) payload.files = patch.files;
    if (patch.assets !== undefined) payload.assets = patch.assets ?? null;
    if (patch.metadata !== undefined) payload.metadata = patch.metadata ?? null;
    if (patch.receipt !== undefined) payload.receipt = patch.receipt ?? null;
    if (patch.productName) payload.product_name = patch.productName;
    if (patch.variants) payload.variants = patch.variants;
    if (patch.productId) payload.product_id = patch.productId;
    if (patch.cost !== undefined) payload.cost = patch.cost;
    if (patch.currency) payload.currency = patch.currency;
    if (patch.triggeredBy) payload.triggered_by = patch.triggeredBy;

    const { error } = await sb.from('jobs').update(payload).eq('id', jobId);
    if (error) throw new Error(`Supabase update job failed: ${error.message}`);
  }

  static async getById(id: string): Promise<Job | null> {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('jobs').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(`Supabase get job failed: ${error.message}`);
    if (!data) return null;
    return dbToJob(data as any);
  }

  static async list(): Promise<{ items: Job[]; total: number }> {
    const sb = getSupabaseClient();
    const { data, error, count } = await sb
      .from('jobs')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw new Error(`Supabase list jobs failed: ${error.message}`);
    return { items: (data ?? []).map((r: any) => dbToJob(r)), total: count ?? (data?.length ?? 0) };
  }
}

