import type { Product } from '../types';
import { getSupabaseClient } from './supabaseClient';

type DbProductRow = {
  id: string;
  name: string;
  category: string;
  price: string | number;
  currency: string;
  images: any;
  assets: any;
  published: boolean;
  created_at: string;
  updated_at: string;
};

function toNumber(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : 0;
}

function dbToProduct(row: DbProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: toNumber(row.price),
    currency: (row.currency as any) || 'USDC',
    images: Array.isArray(row.images) ? row.images : [],
    assets: row.assets ?? undefined,
    published: Boolean(row.published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class ProductsRepo {
  static async upsert(product: Product): Promise<Product> {
    const sb = getSupabaseClient();
    const payload = {
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      currency: product.currency,
      images: product.images ?? [],
      assets: product.assets ?? null,
      published: product.published ?? false,
      created_at: product.createdAt,
      updated_at: product.updatedAt,
    };
    const { data, error } = await sb.from('products').upsert(payload).select('*').single();
    if (error) throw new Error(`Supabase upsert product failed: ${error.message}`);
    return dbToProduct(data as any);
  }

  static async getById(id: string): Promise<Product | null> {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('products').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(`Supabase get product failed: ${error.message}`);
    if (!data) return null;
    return dbToProduct(data as any);
  }

  static async list(opts: { category?: string; published?: boolean | null; q?: string; page?: number; limit?: number } = {}) {
    const sb = getSupabaseClient();
    const page = Math.max(1, opts.page ?? 1);
    const limit = Math.min(50, Math.max(1, opts.limit ?? 12));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let q = sb.from('products').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(from, to);
    if (opts.category) q = q.eq('category', opts.category);
    if (opts.published === true || opts.published === false) q = q.eq('published', opts.published);
    if (opts.q) q = q.ilike('name', `%${opts.q}%`);

    const { data, error, count } = await q;
    if (error) throw new Error(`Supabase list products failed: ${error.message}`);
    return {
      items: (data ?? []).map((r: any) => dbToProduct(r)),
      total: count ?? 0,
      page,
      limit,
    };
  }

  static async patch(id: string, patch: { category?: string; published?: boolean; price?: number }): Promise<Product | null> {
    const sb = getSupabaseClient();
    const payload: any = { updated_at: new Date().toISOString() };
    if (typeof patch.category === 'string') payload.category = patch.category;
    if (typeof patch.published === 'boolean') payload.published = patch.published;
    if (typeof patch.price === 'number') payload.price = patch.price;

    const { data, error } = await sb.from('products').update(payload).eq('id', id).select('*').maybeSingle();
    if (error) throw new Error(`Supabase patch product failed: ${error.message}`);
    if (!data) return null;
    return dbToProduct(data as any);
  }
}

