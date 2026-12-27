import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

function normalizeUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
  if (!cleaned || cleaned.includes('YOUR_PROJECT_ID')) return undefined;
  try {
    const parsed = new URL(cleaned);
    if (parsed.hostname === 'supabase.com' || parsed.hostname === 'app.supabase.com') {
      return undefined;
    }
    return parsed.origin;
  } catch {
    return undefined;
  }
}

function normalizeKey(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
  if (!cleaned || cleaned.includes('YOUR_SUPABASE_ANON_KEY')) return undefined;
  return cleaned;
}

const supabaseUrl = normalizeUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined);
const supabaseAnonKey = normalizeKey(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

const hasRealCredentials = Boolean(supabaseUrl) && Boolean(supabaseAnonKey);

export const isSupabaseConfigured: boolean = hasRealCredentials;

export const supabase: SupabaseClient<Database> | null = hasRealCredentials
  ? createClient<Database>(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
