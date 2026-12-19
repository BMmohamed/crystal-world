import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { adminMode, getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const mode = adminMode();
  if (mode === "demo") redirect("/admin");
  if (mode === "supabase" && (await getAdminSession())) redirect("/admin");
  const { reason } = await searchParams;
  return <LoginForm disabled={mode === "disabled"} reason={reason ?? null} />;
}
