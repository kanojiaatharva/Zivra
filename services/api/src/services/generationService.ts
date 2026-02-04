import { readFile } from 'node:fs/promises';
import { buildPromptsWithGpt5 } from '../ai/promptBuilder';
import { appendJobLog } from '../store/jobLogs';
import { UPLOAD_DIR } from '../config/paths';
import { JobsRepo } from './jobsRepo';
import { ProductsRepo } from './productsRepo';
import fs from 'node:fs';
import { SupabaseStorageService } from './supabaseStorageService';

type ProgressCallback = (update: {
  stage: 'prompts' | 'image' | 'video' | 'done';
  assets?: { video?: string; poster?: string };
  metadata?: Record<string, unknown>;
}) => void;

// Service to handle AI generation of product videos + images via Replicate
export class GenerationService {

  static async generateAssets(
    jobId: string,
    files: string[],
    variants: string[],
    ctx?: { productName?: string; category?: string; modelGender?: 'woman' | 'man' | 'neutral' },
    onProgress?: ProgressCallback
  ): Promise<{ assets: { video?: string; poster?: string }; metadata: Record<string, unknown> }> {
    // IMPORTANT: Dummy generation by default to avoid high-cost AI calls (Replicate / GPT).
    // Set DUMMY_GENERATION=0 to enable the real pipeline.
    const dummyMode = process.env.DUMMY_GENERATION !== '0';

    appendJobLog(jobId, 'info', 'Generation started', { variants, ctx });
    const runStartedAt = Date.now();

    // Helper to update job in DB for real-time UI updates
    const updateJob = async (partialAssets?: { video?: string; poster?: string }, partialMeta?: Record<string, unknown>) => {
      try {
        const existing = await JobsRepo.getById(jobId);
        if (!existing) return;
        const nextAssets = partialAssets ? { ...(existing.assets || {}), ...partialAssets } : undefined;
        const nextMeta = partialMeta ? { ...(existing.metadata || {}), ...partialMeta } : undefined;
        await JobsRepo.update(jobId, {
          assets: nextAssets as any,
          metadata: nextMeta as any,
        } as any);
      } catch {
        // ignore (best-effort)
      }
    };

    const cleanupLocalFiles = async () => {
      const paths = (files ?? []).map((fn) => `${UPLOAD_DIR}/${fn}`);
      await Promise.allSettled(paths.map((p) => fs.promises.unlink(p)));
    };

    const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

    const persistGeneratedAssetsToSupabase = async (input: {
      imageUrls: string[];
      videoUrl?: string;
    }): Promise<{ images: string[]; poster?: string; video?: string }> => {
      const bucket: 'generated' = 'generated';
      const basePrefix = `jobs/${jobId}`;

      const persistedImages: string[] = [];
      for (let i = 0; i < input.imageUrls.length; i++) {
        const src = input.imageUrls[i];
        const objectPath = `${basePrefix}/images/${String(i + 1).padStart(2, '0')}.jpg`;
        const out = await SupabaseStorageService.uploadFromUrl({
          bucket,
          objectPath,
          url: src,
          contentType: 'image/jpeg',
          cacheControl: 'public, max-age=31536000, immutable',
          upsert: true,
        });
        persistedImages.push(out.publicUrl);
      }

      let persistedVideo: string | undefined;
      if (input.videoUrl) {
        const objectPath = `${basePrefix}/video.mp4`;
        const out = await SupabaseStorageService.uploadFromUrl({
          bucket,
          objectPath,
          url: input.videoUrl,
          contentType: 'video/mp4',
          cacheControl: 'public, max-age=31536000, immutable',
          upsert: true,
        });
        persistedVideo = out.publicUrl;
      }

      return {
        images: persistedImages,
        poster: persistedImages[0],
        video: persistedVideo,
      };
    };

    if (dummyMode) {
      appendJobLog(jobId, 'info', '🧪 Dummy generation mode (no Replicate/GPT calls)');

      const job = await JobsRepo.getById(jobId);
      const prod = job ? await ProductsRepo.getById(job.productId) : null;

      const poster =
        prod?.images?.[0] ||
        'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=80';

      // Step 1: pretend to plan prompts
      await updateJob(undefined, { engine: 'DummyPipeline-v1', generatedAt: new Date().toISOString(), prompts: { note: 'dummy' } });
      onProgress?.({ stage: 'prompts', metadata: { prompts: { note: 'dummy' } } });
      appendJobLog(jobId, 'info', '✅ Step 1/3: Prompts ready (dummy)');
      await sleep(1200);

      // Step 2: produce “images”
      const generatedImages = [
        poster,
        poster,
        poster,
        poster,
      ];
      await updateJob({ poster }, { generatedImages });
      onProgress?.({ stage: 'image', assets: { poster }, metadata: { generatedImages } });
      appendJobLog(jobId, 'info', '✅ Step 2/3: Images ready (dummy)', { count: generatedImages.length });
      await sleep(1800);

      // Step 3: produce “video” using a lightweight demo URL
      const videoUrl = 'https://cdn.coverr.co/videos/coverr-fashion-model-posing-in-neon-lights-5636/1080p.mp4';
      await updateJob({ video: videoUrl, poster }, { videoUrl });
      onProgress?.({ stage: 'video', assets: { video: videoUrl, poster }, metadata: { generatedImages } });
      appendJobLog(jobId, 'info', '✅ Step 3/3: Video ready (dummy)', { videoUrl });

      const finalAssets = { video: videoUrl, poster };
      const finalMetadata = {
        engine: 'DummyPipeline-v1',
        generatedImages,
        generatedAt: new Date().toISOString(),
      };

      onProgress?.({ stage: 'done', assets: finalAssets, metadata: finalMetadata });
      await cleanupLocalFiles();
      return { assets: finalAssets, metadata: finalMetadata };
    }

    const primaryFile = files?.[0];
    const primaryPath = primaryFile ? `${UPLOAD_DIR}/${primaryFile}` : null;
    let primaryImage: Buffer | undefined = undefined;
    try {
      primaryImage = primaryPath ? await readFile(primaryPath) : undefined;
      appendJobLog(jobId, 'debug', 'Loaded primary input image', {
        primaryFile,
        primaryPath,
        bytes: primaryImage?.byteLength ?? 0,
      });
    } catch (e: unknown) {
      const err = e as Error;
      appendJobLog(jobId, 'error', 'Primary input image missing on disk; cannot proceed without reference image', {
        primaryFile,
        primaryPath,
        error: err?.message ?? String(err),
      });
      throw new Error('Primary reference image is required');
    }
    if (!primaryImage || primaryImage.byteLength === 0) {
      appendJobLog(jobId, 'error', 'Primary reference image is empty; refusing to proceed to protect product fidelity', {
        primaryFile,
        primaryPath,
      });
      throw new Error('Primary reference image is required');
    }

    // 1) LLM prompt generation (GPT-5)
    const promptsStartedAt = Date.now();
    appendJobLog(jobId, 'info', '🧠 Step 1/3: Building prompts with GPT-5…');
    const promptPlan = await buildPromptsWithGpt5({
      productName: ctx?.productName || 'apparel item',
      category: ctx?.category || 'apparel',
      modelGender: ctx?.modelGender,
      referenceImage: primaryImage,
    });
    const promptsMs = Date.now() - promptsStartedAt;
    appendJobLog(jobId, 'info', '✅ Generated prompts from GPT-5', {
      imagePromptCount: promptPlan.imagePrompts.length,
      videoPromptPreview: promptPlan.videoPrompt.slice(0, 80) + '…',
      tookMs: promptsMs,
    });
    await updateJob(undefined, { prompts: promptPlan, timings: { promptsMs } });
    onProgress?.({ stage: 'prompts', metadata: { prompts: promptPlan, timings: { promptsMs } } });

    // 2) AI image generation (Nano Banana Pro)
    // Poster-first strategy for better model consistency:
    // - Generate poster (image 1) from the original product reference image
    // - Use that poster as an additional reference for images 2-4 (parallel) so the *same model identity* persists
    // - Start video as soon as the poster is ready (in parallel with images 2-4)
    const imagePrompts = (promptPlan.imagePrompts ?? []).slice(0, 4);
    const imagesStartedAt = Date.now();
    appendJobLog(jobId, 'info', '🎨 Step 2/3: Generating AI images with Nano Banana Pro', {
      count: imagePrompts.length,
      strategy: 'poster-first then 3-parallel (poster used as model reference)',
    });

    // Shared state for progressive updates (preserve ordering by index)
    const slots: Array<string | null> = Array.from({ length: imagePrompts.length }).map(() => null);
    let poster: string | undefined;
    const perImageMs: Array<{ idx: number; ms: number; url?: string }> = [];
    let posterReadyAt: number | null = null;
    let videoStartedAt: number | null = null;
    let videoMs: number | null = null;
    let updateChain = Promise.resolve();
    const queueUpdate = (assets?: { video?: string; poster?: string }, meta?: Record<string, unknown>) => {
      updateChain = updateChain.then(() => updateJob(assets, meta));
      return updateChain;
    };
    const currentImages = () => slots.filter(Boolean) as string[];
    const publishImages = () => {
      const imgs = currentImages();
      void queueUpdate(
        { poster },
        {
          generatedImages: imgs,
          timings: {
            promptsMs,
            imagesSoFar: imgs.length,
            posterMs: posterReadyAt ? posterReadyAt - imagesStartedAt : null,
          },
        }
      );
      onProgress?.({
        stage: 'image',
        assets: { poster },
        metadata: {
          generatedImages: imgs,
          timings: {
            promptsMs,
            imagesSoFar: imgs.length,
            posterMs: posterReadyAt ? posterReadyAt - imagesStartedAt : null,
          },
        },
      });
    };

    const fetchBuffer = async (url: string): Promise<Buffer> => {
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok) throw new Error(`Failed to download reference image (${res.status})`);
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    };

    const generateOne = async (idx: number, posterRef?: Buffer) => {
      const startedAt = Date.now();
      const prompt = imagePrompts[idx];
      appendJobLog(jobId, 'info', `🖼️ Starting image ${idx + 1}/${imagePrompts.length}…`, {
        idx,
        promptPreview: prompt.slice(0, 60) + '…',
      });

      const singleResult = await generateAiImages({
        prompts: [prompt],
        referenceImages: idx === 0 ? [primaryImage] : posterRef ? [primaryImage, posterRef] : [primaryImage],
        aspectRatio: '9:16',
        resolution: '2K',
        outputFormat: 'jpg',
      });

      const url = singleResult.images?.[0] ? String(singleResult.images[0]) : '';
      if (!url) throw new Error(`Nano Banana returned no image URL (idx=${idx})`);

      slots[idx] = url;
      const ms = Date.now() - startedAt;
      perImageMs.push({ idx, ms, url });

      if (idx === 0) {
        poster = url;
        posterReadyAt = Date.now();
        appendJobLog(jobId, 'info', '✅ Poster image generated (image 1)', { url });
      } else {
        appendJobLog(jobId, 'info', `✅ Image ${idx + 1} generated`, { url });
      }

      publishImages();
      return url;
    };

    // Generate poster first.
    const posterPromise = generateOne(0);

    // Download poster and use it as a reference image for images 2-4.
    const posterBufferPromise = (async () => {
      const posterUrl = await posterPromise;
      appendJobLog(jobId, 'debug', 'Downloading poster for reference conditioning…', { posterUrl });
      const buf = await fetchBuffer(posterUrl);
      appendJobLog(jobId, 'debug', 'Poster downloaded for reference conditioning', { bytes: buf.byteLength });
      return buf;
    })();

    // Start remaining images once poster reference is available (parallel).
    const otherImagePromises = imagePrompts.slice(1).map((_, i) =>
      (async () => {
        const posterBuf = await posterBufferPromise;
        return generateOne(i + 1, posterBuf);
      })()
    );

    // Start video as soon as poster is ready (don’t wait for remaining images).
    const videoPromise = (async () => {
      const posterUrl = await posterPromise;
      videoStartedAt = Date.now();
      appendJobLog(jobId, 'info', '🎬 Step 3/3: Starting Veo video generation early (in parallel with remaining images)', {
        baseType: 'url',
        baseUrl: posterUrl,
        perfectLoop: true,
        generateAudio: false,
        duration: 6,
        aspectRatio: '9:16 (portrait)',
        resolution: '1080p',
        posterConsistency: 'poster=image[0]',
      });

      const videoUrl = await generateLoopingVideo({
        prompt: promptPlan.videoPrompt,
        baseImage: posterUrl, // MUST match poster for perfect loop + correct UI poster
        duration: 6,
        aspectRatio: '9:16',
        resolution: '1080p',
        negativePrompt:
          'text overlay, watermark, subtitles, extra logos, different garment, changed colorway, wrong pattern, incorrect fabric, artifacts, shaky camera, flicker, zoom in, zoom out, zooming, static camera only zooming, no model movement',
      });

      appendJobLog(jobId, 'info', '✅ Veo video generated!', { videoUrl });
      videoMs = videoStartedAt ? Date.now() - videoStartedAt : null;
      await queueUpdate({ video: videoUrl, poster: posterUrl }, { videoUrl, videoBase: posterUrl, generatedImages: currentImages() });
      onProgress?.({ stage: 'video', assets: { video: videoUrl, poster: posterUrl }, metadata: { generatedImages: currentImages() } });
      return videoUrl;
    })();

    // Wait for the other images to complete.
    const settled = await Promise.allSettled([posterPromise, ...otherImagePromises]);
    const failures = settled.filter((r) => r.status === 'rejected') as PromiseRejectedResult[];
    if (failures.length) {
      throw new Error(`Image generation failed (${failures.length}/${imagePrompts.length}).`);
    }

    // Ensure we have 4 images for the storefront layout.
    const generatedImages = currentImages();
    if (generatedImages.length < 4) {
      throw new Error(`Expected 4 images, got ${generatedImages.length}.`);
    }
    const imagesMs = Date.now() - imagesStartedAt;

    // Wait for the video (might already be done).
    const videoUrl = await videoPromise;
    await updateChain;

    const totalMs = Date.now() - runStartedAt;
    appendJobLog(jobId, 'info', '✅ All images generated', {
      count: generatedImages.length,
      poster,
      tookMs: imagesMs,
    });

    const finalAssets = { video: videoUrl, poster };
    const finalMetadata = {
      engine: 'ReplicatePipeline-v1',
      prompts: promptPlan,
      generatedImages,
      poster,
      videoBase: poster,
      timings: {
        promptsMs,
        imagesMs,
        perImageMs: perImageMs.sort((a, b) => a.idx - b.idx),
        posterMs: posterReadyAt ? posterReadyAt - imagesStartedAt : null,
        videoMs,
        videoStartedAfterMs: videoStartedAt ? videoStartedAt - imagesStartedAt : null,
        totalMs,
      },
      generatedAt: new Date().toISOString(),
    };

    // 4) Persist Replicate assets into Supabase Storage so URLs never expire.
    // Replicate delivery URLs are temporary; we store the actual bytes in our own bucket and
    // then update job/product to use the Supabase public URLs.
    try {
      appendJobLog(jobId, 'info', '☁️ Persisting generated assets to Supabase Storage…', {
        imageCount: generatedImages.length,
        hasVideo: !!videoUrl,
      });
      const persisted = await persistGeneratedAssetsToSupabase({
        imageUrls: generatedImages,
        videoUrl,
      });

      // Update DB to point at permanent URLs
      await updateJob(
        { poster: persisted.poster, video: persisted.video },
        {
          generatedImages: persisted.images,
          poster: persisted.poster,
          videoUrl: persisted.video,
          videoBase: persisted.poster,
          sourceAssets: {
            images: generatedImages,
            poster,
            videoUrl,
          },
        }
      );

      if (persisted.video) finalAssets.video = persisted.video;
      finalAssets.poster = persisted.poster;
      (finalMetadata as any).generatedImages = persisted.images;
      (finalMetadata as any).poster = persisted.poster;
      if (persisted.video) (finalMetadata as any).videoUrl = persisted.video;
      (finalMetadata as any).videoBase = persisted.poster;
      (finalMetadata as any).sourceAssets = {
        images: generatedImages,
        poster,
        videoUrl,
      };

      appendJobLog(jobId, 'info', '✅ Assets persisted to Supabase Storage', {
        poster: persisted.poster,
        video: persisted.video,
      });
    } catch (e: unknown) {
      const err = e as Error;
      appendJobLog(jobId, 'error', 'Failed to persist assets to Supabase Storage (falling back to Replicate URLs)', {
        error: err?.message ?? String(err),
      });
      // best-effort: keep Replicate URLs
    }

    onProgress?.({ stage: 'done', assets: finalAssets, metadata: finalMetadata });
    await cleanupLocalFiles();

    return { assets: finalAssets, metadata: finalMetadata };
  }
}
