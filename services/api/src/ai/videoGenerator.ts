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

export async function generateLoopingVideo(params: {
  prompt: string;
  baseImage: Buffer | string; // Buffer or URL - this will be BOTH first and last frame for perfect loop
  duration?: number;
  aspectRatio?: '16:9' | '9:16';
  resolution?: '720p' | '1080p';
  seed?: number;
  negativePrompt?: string;
}): Promise<string> {
  if (!hasReplicateToken()) {
    // Demo fallback - portrait fashion video
    return 'https://cdn.coverr.co/videos/coverr-fashion-model-posing-in-neon-lights-5636/1080p.mp4';
  }

  const replicate = await getReplicate();

  // Use 9:16 portrait for fashion videos (vertical/mobile-first)
  const aspectRatio = params.aspectRatio ?? '9:16';

  const input: Record<string, unknown> = {
    prompt: params.prompt,
    // First frame = base image
    image: params.baseImage,
    // Last frame = same image for PERFECT seamless loop
    last_frame: params.baseImage,
    duration: params.duration ?? 6,
    aspect_ratio: aspectRatio,
    resolution: params.resolution ?? '1080p',
    generate_audio: false,
  };
  
  if (typeof params.seed === 'number') input.seed = params.seed;
  if (params.negativePrompt) input.negative_prompt = params.negativePrompt;

  const output = await replicate.run('google/veo-3.1-fast', { input });
  const url = coerceUrl(output);
  if (!url) throw new Error('Veo returned no video URL');
  return url;
}
