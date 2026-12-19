import { SettingsForm } from "@/components/admin/SettingsForm";
import { adminGetSettings } from "@/lib/admin-data";

export default async function AdminSettingsPage() {
  return <SettingsForm initial={await adminGetSettings()} />;
}

export const dynamic = "force-dynamic";
