import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

function supabaseUrl(): string {
  return process.env.SUPABASE_URL || '';
}

function supabaseKey(): string {
  // NOTE: In this repo we use SUPABASE_SERVICE_ROLE_KEY server-side.
  // In your current setup this may actually be an anon key (demo mode).
  return process.env.SUPABASE_SERVICE_ROLE_KEY || '';
}

export function getSupabaseClient(): SupabaseClient {
  if (client) return client;
  const url = supabaseUrl();
  const key = supabaseKey();
  if (!url) throw new Error('Missing SUPABASE_URL');
  if (!key) throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY');

  client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return client;
}

export function getSupabaseUrl(): string {
  const url = supabaseUrl();
  if (!url) throw new Error('Missing SUPABASE_URL');
  return url;
}

