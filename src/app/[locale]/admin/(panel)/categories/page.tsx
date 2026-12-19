import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { adminListCategories } from "@/lib/admin-data";
import { translationEnabled } from "@/lib/translate";

export default async function AdminCategoriesPage() {
  return <CategoriesManager initial={await adminListCategories()} translateEnabled={translationEnabled()} />;
}

export const dynamic = "force-dynamic";
