import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase clients.
 *  - `supabasePublic()`  anon key, no session: catalog reads + order RPCs (RLS applies).
 *                        Safe inside static / ISR rendering because it touches no cookies.
 *  - `supabaseService()` service-role key, server only: admin writes after the
 *                        caller has been verified as an admin.
 * The cookie-aware auth client for /admin lives in `src/lib/supabase-auth.ts`.
 *
 * Without the env vars the app runs on the in-memory demo catalog, but ONLY off
 * Vercel (local dev / local `next start`). On Vercel, missing keys fail loudly
 * instead of silently serving demo products or taking in-memory orders.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const STORAGE_BUCKET = "store-media";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

/** True when the demo (mock) data source may be used: no Supabase env AND not running on Vercel. */
export function demoDataAllowed(): boolean {
  return !isSupabaseConfigured() && !process.env.VERCEL;
}

/** Call before any mock fallback. Throws on Vercel when Supabase env vars are missing. */
export function assertDemoAllowed(): void {
  if (!demoDataAllowed()) {
    throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see SETUP.md).");
  }
}

let publicClient: SupabaseClient | null = null;
export function supabasePublic(): SupabaseClient {
  if (!isSupabaseConfigured()) throw new Error("Supabase is not configured");
  publicClient ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return publicClient;
}

let serviceClient: SupabaseClient | null = null;
export function supabaseService(): SupabaseClient {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  serviceClient ??= createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return serviceClient;
}
