import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminMode, getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  if (adminMode() === "disabled") redirect("/admin/login?reason=disabled");
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return (
    <AdminShell mode={session.mode} email={session.email}>
      {children}
    </AdminShell>
  );
}
