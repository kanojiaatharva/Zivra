import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { PaymentService } from '../services/paymentService';
import { GenerationService } from '../services/generationService';
import { AgentService } from '../services/agentService';
import { ReceiptService } from '../services/receiptService';
import type { Job, Product } from '../types';
import { appendJobLog, getJobLogs, initJobLogs } from '../store/jobLogs';
import fs from 'node:fs';
import { JobsRepo } from '../services/jobsRepo';
import { ProductsRepo } from '../services/productsRepo';
import { SupabaseStorageService } from '../services/supabaseStorageService';

function isReplicateDeliveryUrl(u: unknown): u is string {
  return typeof u === 'string' && u.includes('replicate.delivery');
}

async function persistGeneratedAssetsIfNeeded(jobId: string, input: {
  assets: { video?: string; poster: string };
  generatedImages: string[];
}): Promise<{ assets: { video?: string; poster: string }; generatedImages: string[] }>{
  const bucket: 'generated' = 'generated';
  const basePrefix = `jobs/${jobId}`;

  const imagesNeedPersist = input.generatedImages.some(isReplicateDeliveryUrl);
  const videoNeedPersist = isReplicateDeliveryUrl(input.assets.video);
  const posterNeedPersist = isReplicateDeliveryUrl(input.assets.poster);
  if (!imagesNeedPersist && !videoNeedPersist && !posterNeedPersist) {
    return { assets: input.assets, generatedImages: input.generatedImages };
  }

  const persistedImages = await Promise.all(
    input.generatedImages.map(async (src, idx) => {
      if (!isReplicateDeliveryUrl(src)) return src;
      const objectPath = `${basePrefix}/images/${String(idx + 1).padStart(2, '0')}.jpg`;
      const out = await SupabaseStorageService.uploadFromUrl({
        bucket,
        objectPath,
        url: src,
        contentType: 'image/jpeg',
        cacheControl: 'public, max-age=31536000, immutable',
        upsert: true,
      });
      return out.publicUrl;
    })
  );

  let persistedVideo: string | undefined = input.assets.video;
  if (isReplicateDeliveryUrl(input.assets.video)) {
    const out = await SupabaseStorageService.uploadFromUrl({
      bucket,
      objectPath: `${basePrefix}/video.mp4`,
      url: input.assets.video,
      contentType: 'video/mp4',
      cacheControl: 'public, max-age=31536000, immutable',
      upsert: true,
    });
    persistedVideo = out.publicUrl;
  }

  // Poster should match image[0] for UX + looping preview.
  const persistedPoster = persistedImages[0] || input.assets.poster;

  return {
    assets: { ...input.assets, poster: persistedPoster, video: persistedVideo },
    generatedImages: persistedImages,
  };
}

function parseVariants(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((x) => typeof x === 'string' && x.trim()).map((s) => s.trim());
  if (typeof raw === 'string') {
    // supports: "S,M,L" or '["S","M"]'
    const trimmed = raw.trim();
    if (!trimmed) return ['M'];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string' && x.trim()).map((s) => s.trim());
      } catch {
        // fallthrough
      }
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return ['M'];
}

function getBaseUrl(req: Request): string {
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol;
  const host = req.get('host');
  return `${proto}://${host}`;
}

function getPaymentSignature(req: Request): string | null {
  const headerSig = req.get('payment-signature');
  if (typeof headerSig === 'string' && headerSig.trim()) return headerSig.trim();
  const bodySig = (req.body as any)?.paymentSignature;
  if (typeof bodySig === 'string' && bodySig.trim()) return bodySig.trim();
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

async function cleanupUploadedFiles(req: Request) {
  const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
  if (!files) return;
  const all = Object.values(files).flat();
  await Promise.allSettled(all.map((f) => fs.promises.unlink(f.path)));
}

async function uploadJobFilesToSupabase(jobId: string, req: Request): Promise<{ fileUrls: string[]; fileNames: string[] }> {
  const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
  if (!files) return { fileUrls: [], fileNames: [] };
  const all = Object.values(files).flat();
  const uploads: Array<Promise<{ url: string; filename: string }>> = all.map(async (f) => {
    const objectPath = `jobs/${jobId}/${f.filename}`;
    const { publicUrl } = await SupabaseStorageService.uploadLocalFile({
      bucket: 'uploads',
      objectPath,
      localFilePath: f.path,
      contentType: f.mimetype,
      upsert: true,
    });
    return { url: publicUrl, filename: f.filename };
  });
  const results = await Promise.all(uploads);
  return { fileUrls: results.map((r) => r.url), fileNames: results.map((r) => r.filename) };
}

export class JobController {

  // x402-style "first request": returns 402 + PAYMENT-REQUIRED header (no files, no job created)
  static async quoteJob(req: Request, res: Response): Promise<void> {
    try {
      const { category } = req.body ?? {};
      const variants = parseVariants((req.body as any)?.variants);
      const normalizedCategory =
        typeof category === 'string' && category.trim() ? category.trim().toLowerCase() : 'woman';

      const baseCost = 0.05;
      const variantCost = Math.max(0, variants.length - 1) * 0.01;
      const totalCost = baseCost + Math.max(0, variantCost);

      const policyCheck = await AgentService.checkPolicies(totalCost, normalizedCategory);
      if (!policyCheck.allowed) {
        res.status(403).json({ error: `Policy Violation: ${policyCheck.reason}` });
        return;
      }

      const quoteId = `quote_${uuidv4()}`;
      const paymentRequest = PaymentService.generatePaymentRequest(quoteId, totalCost);
      res
        .status(402)
        .set('PAYMENT-REQUIRED', JSON.stringify(paymentRequest))
        .json({ paymentRequired: true, payment: paymentRequest });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
  
  static async createJob(req: Request, res: Response): Promise<void> {
    try {
      const { productId, productName, category, price, payerAddress, isAutoTrigger } = req.body;
      const rawModelGender = (req.body as any)?.modelGender;
      const modelGender =
        rawModelGender === 'woman' || rawModelGender === 'man' || rawModelGender === 'neutral'
          ? (rawModelGender as 'woman' | 'man' | 'neutral')
          : undefined;
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const variants = parseVariants((req.body as any)?.variants);
      const baseUrl = getBaseUrl(req);
      const normalizedCategory =
        typeof category === 'string' && category.trim() ? category.trim().toLowerCase() : 'woman';
      const paymentSignature = getPaymentSignature(req);

      // Calculate cost
      const baseCost = 0.05;
      const variantCost = Math.max(0, variants.length - 1) * 0.01;
      const totalCost = baseCost + Math.max(0, variantCost);

      // Agent Policy Check
      const policyCheck = await AgentService.checkPolicies(totalCost, normalizedCategory);
      if (!policyCheck.allowed) {
        res.status(403).json({ error: `Policy Violation: ${policyCheck.reason}` });
        return;
      }

      // x402-style: if no signature, respond 402 with payment instructions (best-effort cleanup)
      if (!paymentSignature) {
        await cleanupUploadedFiles(req);
        const quoteId = `quote_${uuidv4()}`;
        const paymentRequest = PaymentService.generatePaymentRequest(quoteId, totalCost);
        res
          .status(402)
          .set('PAYMENT-REQUIRED', JSON.stringify(paymentRequest))
          .json({ error: 'Payment required', payment: paymentRequest });
        return;
      }

      const jobId = `job_${uuidv4()}`;
      initJobLogs(jobId);
      appendJobLog(jobId, 'info', 'Job created', { productName, variants, payerAddress, isAutoTrigger });

      // Verify Payment (Mocked)
      const paymentResult = await PaymentService.verifyPayment(
        jobId,
        totalCost,
        payerAddress || '0xUser',
        paymentSignature
      );
      if (!paymentResult.success) {
        res.status(402).json({ error: paymentResult.error || 'Payment failed' });
        return;
      }
      appendJobLog(jobId, 'info', 'Payment verified', { amount: totalCost, currency: 'USDC', txHash: paymentResult.txHash });
      
      // Update Agent Spend
      await AgentService.recordSpend(totalCost);

      const { fileUrls, fileNames } = await uploadJobFilesToSupabase(jobId, req);
      appendJobLog(jobId, 'debug', 'Uploaded files (Supabase Storage)', { fileNames, fileUrls });

      // Ensure a product exists
      let product: Product | undefined = undefined;
      if (typeof productId === 'string' && productId.trim()) {
        product = await ProductsRepo.getById(productId.trim()) ?? undefined;
      }
      if (!product) {
        const name = typeof productName === 'string' && productName.trim() ? productName.trim() : 'New Product';
        const numericPrice = typeof price === 'string' ? Number(price) : typeof price === 'number' ? price : 49.9;
        product = {
          id: `prod_${uuidv4()}`,
          name,
          category: normalizedCategory,
          price: Number.isFinite(numericPrice) ? numericPrice : 49.9,
          currency: 'USDC',
          images: fileUrls,
          published: false,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        };
      } else if (fileUrls.length) {
        product.images = Array.from(new Set([...(product.images ?? []), ...fileUrls]));
        product.updatedAt = nowIso();
      }
      product = await ProductsRepo.upsert(product);

      const newJob: Job = {
        id: jobId,
        productId: product.id,
        productName: product.name,
        variants,
        status: 'processing',
        cost: totalCost,
        currency: 'USDC',
        txHash: paymentResult.txHash,
        createdAt: nowIso(),
        files: fileUrls,
        triggeredBy: isAutoTrigger ? 'Agent' : 'User',
        receipt: undefined,
      };

      await JobsRepo.insert(newJob);
      appendJobLog(jobId, 'info', 'Job queued for generation', { jobId: newJob.id, productId: newJob.productId });

      // Trigger Async Generation
      GenerationService.generateAssets(jobId, fileNames, newJob.variants, {
        productName: product.name,
        category: product.category,
        modelGender,
      }).then(async (result) => {
        const existingJob = await JobsRepo.getById(jobId);
        if (!existingJob) return;

        const generatedImagesFromResult = Array.isArray(result?.metadata?.generatedImages)
          ? result.metadata.generatedImages.filter((x: unknown) => typeof x === 'string')
          : [];

        const finalAssets = {
          ...result.assets,
          poster: result.assets?.poster || product?.images?.[0],
        };

        // Safety net: if Replicate URLs slipped through (or persistence failed transiently),
        // persist them here before writing job/product so storefront URLs don't expire.
        let persisted = { assets: finalAssets, generatedImages: generatedImagesFromResult };
        try {
          persisted = await persistGeneratedAssetsIfNeeded(jobId, {
            assets: finalAssets,
            generatedImages: generatedImagesFromResult,
          });
        } catch (e: unknown) {
          const err = e as Error;
          appendJobLog(jobId, 'error', 'Asset persistence retry (publish step) failed; leaving URLs as-is', {
            error: err?.message ?? String(err),
          });
        }

        await JobsRepo.update(jobId, {
          status: 'completed',
          assets: persisted.assets,
          metadata: {
            ...(result.metadata || {}),
            ...(persisted.generatedImages.length ? { generatedImages: persisted.generatedImages, poster: persisted.assets.poster, videoUrl: persisted.assets.video } : {}),
          },
        } as any);

        appendJobLog(jobId, 'info', 'Generation completed', { assets: persisted.assets, metadataKeys: Object.keys(result.metadata || {}) });

        // Generate Receipt
        const receipt = ReceiptService.generateReceipt(jobId, paymentResult.txHash, totalCost, [
          'mock_ipfs_cid_glb',
          'mock_ipfs_cid_mp4',
        ]);
        await JobsRepo.update(jobId, { receipt } as any);

        // Publish assets to product
        const prod = await ProductsRepo.getById(existingJob.productId);
        if (prod) {
          prod.assets = persisted.assets;
          prod.published = true;
          const generatedImages = persisted.generatedImages;
          if (generatedImages.length) {
            // Storefront + Merchant Studio should show ONLY generated outputs (4x 9:16),
            // not the original uploaded reference images.
            // Keep order, and dedupe while preserving sequence.
            const seen = new Set<string>();
            prod.images = generatedImages.filter((u) => {
              if (seen.has(u)) return false;
              seen.add(u);
              return true;
            });
          }
          prod.updatedAt = nowIso();
          await ProductsRepo.upsert(prod);
          appendJobLog(jobId, 'info', 'Product published to storefront', {
            productId: prod.id,
            imagesCount: prod.images.length,
            hasVideo: !!prod.assets?.video,
          });
        }

        // Async Anchor
        await ReceiptService.anchorReceiptOnChain(receipt);
        appendJobLog(jobId, 'info', 'Receipt anchored (mock)', { signature: receipt.signature });
      }).catch((err) => {
        void JobsRepo.update(jobId, {
          status: 'failed',
          metadata: { error: err instanceof Error ? err.message : String(err) },
        } as any);
        appendJobLog(jobId, 'error', 'Generation failed', { error: err instanceof Error ? err.stack || err.message : String(err) });
      });

      res.status(201).json(newJob);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  static async getJobs(req: Request, res: Response) {
    const data = await JobsRepo.list();
    res.json({ items: data.items, total: data.total });
  }

  static async getJob(req: Request, res: Response) {
    const id = paramString(req, 'id');
    if (!id) {
      res.status(400).json({ error: 'id is required' });
      return;
    }
    const job = await JobsRepo.getById(id);
    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }
    res.json(job);
  }

  static async getJobLogs(req: Request, res: Response) {
    const jobId = paramString(req, 'id');
    if (!jobId) {
      res.status(400).json({ error: 'id is required' });
      return;
    }
    const job = await JobsRepo.getById(jobId);
    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }
    // Prefer DB logs (durable); fall back to in-memory if DB unavailable.
    try {
      const mod = await import('../services/jobLogsRepo');
      const dbLogs = await mod.JobLogsRepo.list(jobId);
      res.json({ jobId, logs: dbLogs });
    } catch {
      res.json({ jobId, logs: getJobLogs(jobId) });
    }
  }
}
