type ReplicateClient = {
  run: (model: string, opts: { input: any }) => Promise<any>;
};

let cached: ReplicateClient | null = null;

export async function getReplicate(): Promise<ReplicateClient> {
  if (cached) return cached;

  // Replicate package is ESM-first; use dynamic import for CommonJS TS config.
  const mod: any = await import('replicate');
  const Replicate = mod?.default ?? mod;
  cached = new Replicate();
  return cached!;
}

export function hasReplicateToken(): boolean {
  return !!process.env.REPLICATE_API_TOKEN;
}

