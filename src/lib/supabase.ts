import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  || import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

// Solo una URL de proyecto de Supabase: con otra cosa la tienda usa el catálogo de respaldo.
export const isSupabaseConfigured = Boolean(
  supabaseUrl && /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(supabaseUrl) && supabaseKey,
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function checkSupabaseConnection() {
  if (!supabase) return { connected: false, error: "Falta VITE_SUPABASE_PUBLISHABLE_KEY" };
  const { error } = await supabase.rpc("nonitas_catalog").limit(1);
  return { connected: !error, error: error?.message ?? null };
}
