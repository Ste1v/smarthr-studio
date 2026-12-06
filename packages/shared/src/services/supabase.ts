import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const SUPABASE_URL = env.VITE_SUPABASE_URL?.trim() || '';
export const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY?.trim() || '';
export const WEB_APP_URL = (env.VITE_WEB_APP_URL?.trim() || 'http://localhost:5173').replace(/\/$/, '');

export function isSupabaseConfigured(): boolean {
  return (
    SUPABASE_URL.length > 0 &&
    SUPABASE_ANON_KEY.length > 0 &&
    !SUPABASE_URL.includes('your-project-id') &&
    !SUPABASE_ANON_KEY.includes('your-supabase-anon-key')
  );
}

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!clientInstance) {
    clientInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return clientInstance;
}

export function slugifyCompanyName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 36);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'company'}-${suffix}`;
}

export async function uploadCvToStorage(
  file: File,
  companyId: string
): Promise<{ storagePath: string; filename: string } | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const ensuredPdf = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`;
  const uniquePrefix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const filePath = `${companyId}/${uniquePrefix}-${ensuredPdf}`;

  const { error } = await supabase.storage.from('cvs').upload(filePath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: 'application/pdf',
  });

  if (error) {
    throw new Error(error.message || 'Failed to upload CV PDF.');
  }

  return {
    storagePath: filePath,
    filename: file.name,
  };
}

export async function getSignedCvUrl(storagePathOrUrl: string): Promise<string | null> {
  if (!storagePathOrUrl) return null;
  if (/^https?:\/\//i.test(storagePathOrUrl)) {
    return storagePathOrUrl;
  }
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase.storage
    .from('cvs')
    .createSignedUrl(storagePathOrUrl, 300);
  if (error) {
    throw new Error(error.message || 'Could not generate CV link.');
  }
  return data.signedUrl;
}
