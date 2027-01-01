import { createClient } from "@supabase/supabase-js";

/**
 * Server-only client for trusted API routes. Never import this module from a
 * Client Component or expose the secret key through NEXT_PUBLIC_* variables.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("The server-only Supabase secret key is not configured.");
  }

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
