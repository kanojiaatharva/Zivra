import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { Product } from '../types';
import { ProductsRepo } from '../services/productsRepo';

function toNumber(value: unknown, fallback: number): number {
  const n = typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN;
  return Number.isFinite(n) ? n : fallback;
}

function reqString(x: unknown): string | null {
  return typeof x === 'string' && x.trim() ? x.trim() : null;
}

function parseBool(x: unknown): boolean | null {
  if (typeof x === 'boolean') return x;
  if (typeof x === 'string') {
    const v = x.trim().toLowerCase();
    if (v === 'true') return true;
    if (v === 'false') return false;
  }
  return null;
}

function nowIso(): string {
  return new Date().toISOString();
}

function paramString(req: Request, key: string): string | null {
  const raw = (req.params as any)?.[key];
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === 'string' && raw[0].trim()) return raw[0].trim();
  return null;
}

export class ProductController {
  static async createProduct(req: Request, res: Response) {
    const { name, category, price, images } = req.body ?? {};
    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: 'name is required' });
      return;
    }

    const product: Product = {
      id: `prod_${uuidv4()}`,
      name,
      category: typeof category === 'string' && category.trim() ? category.trim().toLowerCase() : 'woman',
      price: toNumber(price, 49.9),
      currency: 'USDC',
      images: Array.isArray(images) ? images.filter((x) => typeof x === 'string') : [],
      published: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };

    const saved = await ProductsRepo.upsert(product);
    res.status(201).json(saved);
  }

  static async listProducts(req: Request, res: Response) {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const published = parseBool(req.query.published);
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : undefined;
    const page = toNumber(req.query.page, 1);
    const limit = Math.min(50, Math.max(1, toNumber(req.query.limit, 12)));

    const data = await ProductsRepo.list({
      category: category ? category.toLowerCase() : undefined,
      published,
      q,
      page,
      limit,
    });
    res.json(data);
  }

  static async getProduct(req: Request, res: Response) {
    const id = paramString(req, 'id');
    if (!id) {
      res.status(400).json({ error: 'id is required' });
      return;
    }
    const product = await ProductsRepo.getById(id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json(product);
  }

  static async patchProduct(req: Request, res: Response) {
    const id = paramString(req, 'id');
    if (!id) {
      res.status(400).json({ error: 'id is required' });
      return;
    }
    const product = await ProductsRepo.getById(id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const nextCategory = reqString((req.body ?? {}).category);
    const nextPublished = parseBool((req.body ?? {}).published);
    const priceRaw = (req.body ?? {}).price;
    const nextPrice = priceRaw === undefined ? null : toNumber(priceRaw, NaN);

    if (nextCategory !== null) {
      product.category = nextCategory;
    }
    if (nextPublished !== null) {
      product.published = nextPublished;
    }
    if (nextPrice !== null) {
      if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
        res.status(400).json({ error: 'price must be a positive number' });
        return;
      }
      product.price = nextPrice;
    }

    product.updatedAt = nowIso();
    const saved = await ProductsRepo.upsert(product);
    res.json(saved);
  }
}


