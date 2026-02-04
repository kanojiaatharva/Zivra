import { getReplicate, hasReplicateToken } from './replicateClient';

function coerceUrl(output: unknown): string {
  if (!output) return '';
  if (typeof output === 'string') return output;
  if (typeof output === 'object' && output !== null && 'url' in output) {
    const urlFn = (output as { url: unknown }).url;
    if (typeof urlFn === 'function') return urlFn();
  }
  return '';
}

export async function generateAiImages(params: {
  prompts: string[];
  referenceImage?: Buffer; // legacy single reference (kept for backward compat)
  referenceImages?: Buffer[]; // preferred: multiple refs (e.g. product + poster/model)
  aspectRatio?: 'match_input_image' | '9:16' | '4:5' | '3:4' | '4:3' | '1:1' | '16:9';
  resolution?: '1K' | '2K' | '4K';
  outputFormat?: 'jpg' | 'png';
}): Promise<{ images: string[]; poster?: string }> {
  if (!hasReplicateToken()) {
    // fallback URLs - portrait fashion images
    return {
      images: [
        'https://images.unsplash.com/photo-1520975958225-8d9f5b4d6c4b?w=800&q=80',
        'https://images.unsplash.com/photo-1520975693411-88b47b77a1c9?w=800&q=80',
        'https://images.unsplash.com/photo-1520975772662-bb4f6d7046f0?w=800&q=80',
        'https://images.unsplash.com/photo-1520975867597-0b273c7e7c2a?w=800&q=80',
      ],
      poster: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=80',
    };
  }

  const replicate = await getReplicate();
  const images: string[] = [];
  const refImages =
    Array.isArray(params.referenceImages) && params.referenceImages.length
      ? params.referenceImages
      : params.referenceImage
        ? [params.referenceImage]
        : [];

  // Generate up to 4 images (portrait) to match the storefront layout.
  for (const prompt of params.prompts.slice(0, 4)) {
    const input: Record<string, unknown> = {
      prompt,
      resolution: params.resolution ?? '2K',
      aspect_ratio: params.aspectRatio ?? '9:16', // Portrait to match video
      output_format: params.outputFormat ?? 'jpg',
      safety_filter_level: 'block_only_high',
    };
    if (refImages.length) {
      input.image_input = refImages;
    }
    const output = await replicate.run('google/nano-banana', { input });
    const url = coerceUrl(output);
    if (url) images.push(url);
  }

  return { images, poster: images[0] };
}
