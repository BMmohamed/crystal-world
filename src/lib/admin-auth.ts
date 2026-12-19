import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "./supabase";
import { supabaseAuthServer } from "./supabase-auth";

/**
 * "supabase": real auth (Supabase session + admin_users row).
 * "demo":     no Supabase env in development — admin works on the in-memory mock catalog.
 * "disabled": no Supabase env in production — admin is locked.
 */
export type AdminMode = "supabase" | "demo" | "disabled";

export function adminMode(): AdminMode {
  if (isSupabaseConfigured()) return "supabase";
  return process.env.NODE_ENV === "production" ? "disabled" : "demo";
}

export interface AdminSession {
  mode: AdminMode;
  userId: string | null;
  email: string | null;
}

/** Returns the admin session, or null when the caller is not an admin. */
export async function getAdminSession(): Promise<AdminSession | null> {
  const mode = adminMode();
  if (mode === "demo") return { mode, userId: null, email: "demo@local" };
  if (mode === "disabled") return null;
  const sb = await supabaseAuthServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: isAdmin } = await sb.rpc("is_admin");
  if (!isAdmin) return null;
  return { mode, userId: data.user.id, email: data.user.email ?? null };
}

/** Route-handler guard: `const guard = await requireAdminApi(); if (guard instanceof NextResponse) return guard;` */
export async function requireAdminApi(): Promise<AdminSession | NextResponse> {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return session;
}
