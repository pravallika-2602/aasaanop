import { createClient } from '@supabase/supabase-js';

// Read env variables from Vite environment
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder-project.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key';

if (supabaseUrl === 'https://placeholder-project.supabase.co') {
  console.warn(
    '⚠️ AasaanOp Warning: VITE_SUPABASE_URL is not configured in .env. Falling back to placeholder client.'
  );
}

// Create and export the Supabase Client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
