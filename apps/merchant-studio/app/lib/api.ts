export function apiBaseUrl() {
  // Default to the deployed API to avoid leaking localhost in production UX.
  // For local dev, set NEXT_PUBLIC_API_URL in `apps/merchant-studio/.env`.
  return process.env.NEXT_PUBLIC_API_URL || 'https://lablab-arc-api-production.up.railway.app';
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${apiBaseUrl()}${path}`);
  if (!res.ok) throw new Error(`GET ${path} failed`);
  return res.json() as Promise<T>;
}

export async function apiPostJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${apiBaseUrl()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} failed`);
  return res.json() as Promise<T>;
}


