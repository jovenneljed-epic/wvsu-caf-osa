import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const isConfigured =
  Boolean(url && anonKey) &&
  !String(url).includes('YOUR_PROJECT_REF') &&
  !String(anonKey).includes('YOUR_SUPABASE_');

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(url!, anonKey!)
  : null;

export const isFrontendSupabaseConfigured = isConfigured;
