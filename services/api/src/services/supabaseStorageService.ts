import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getSupabaseClient, getSupabaseUrl } from './supabaseClient';

type UploadInput = {
  bucket: 'uploads' | 'generated';
  objectPath: string; // path inside bucket
  localFilePath: string;
  contentType?: string;
  upsert?: boolean;
};

type UploadBytesInput = {
  bucket: 'uploads' | 'generated';
  objectPath: string; // path inside bucket
  bytes: Buffer | ArrayBuffer | Uint8Array;
  contentType?: string;
  upsert?: boolean;
  cacheControl?: string;
};

type UploadFromUrlInput = {
  bucket: 'uploads' | 'generated';
  objectPath: string; // path inside bucket
  url: string;
  contentType?: string;
  upsert?: boolean;
  cacheControl?: string;
};

export class SupabaseStorageService {
  static publicUrl(bucket: string, objectPath: string) {
    const base = getSupabaseUrl().replace(/\/$/, '');
    return `${base}/storage/v1/object/public/${bucket}/${objectPath}`;
  }

  static async uploadBytes(input: UploadBytesInput): Promise<{ publicUrl: string; objectPath: string }> {
    const sb = getSupabaseClient();
    const { error } = await sb.storage.from(input.bucket).upload(input.objectPath, input.bytes as any, {
      upsert: input.upsert ?? true,
      contentType: input.contentType,
      cacheControl: input.cacheControl,
    });
    if (error) throw new Error(`Supabase upload failed (${input.bucket}/${input.objectPath}): ${error.message}`);

    return {
      publicUrl: this.publicUrl(input.bucket, input.objectPath),
      objectPath: input.objectPath,
    };
  }

  static async uploadLocalFile(input: UploadInput): Promise<{ publicUrl: string; objectPath: string }> {
    const sb = getSupabaseClient();
    const bytes = await readFile(input.localFilePath);
    const ext = path.extname(input.localFilePath);
    const contentType = input.contentType || (ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : undefined);

    const { error } = await sb.storage.from(input.bucket).upload(input.objectPath, bytes, {
      upsert: input.upsert ?? true,
      contentType,
    });
    if (error) throw new Error(`Supabase upload failed (${input.bucket}/${input.objectPath}): ${error.message}`);

    return {
      publicUrl: this.publicUrl(input.bucket, input.objectPath),
      objectPath: input.objectPath,
    };
  }

  static async uploadFromUrl(input: UploadFromUrlInput): Promise<{ publicUrl: string; objectPath: string; contentType?: string }> {
    const res = await fetch(input.url, { redirect: 'follow' });
    if (!res.ok) {
      throw new Error(`Failed to download asset (${res.status}): ${input.url}`);
    }
    const ct = input.contentType || res.headers.get('content-type') || undefined;
    const ab = await res.arrayBuffer();
    const bytes = Buffer.from(ab);
    const out = await this.uploadBytes({
      bucket: input.bucket,
      objectPath: input.objectPath,
      bytes,
      contentType: ct,
      upsert: input.upsert,
      cacheControl: input.cacheControl,
    });
    return { ...out, contentType: ct };
  }
}

