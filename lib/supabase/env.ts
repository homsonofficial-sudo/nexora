/**
 * Supabase public configuration. The anon key is safe in the browser
 * because every private table is protected by Row Level Security.
 * The service-role key is never read by app code.
 *
 * Returns null until Homson connects a Supabase project, so the
 * skeleton runs before integration; features that need the database
 * fail loudly via requireSupabaseEnv() instead of silently faking data.
 */
export function getSupabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || url.includes("YOUR-PROJECT")) return null;
  return { url, anonKey };
}

export function requireSupabaseEnv(): { url: string; anonKey: string } {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  return env;
}
