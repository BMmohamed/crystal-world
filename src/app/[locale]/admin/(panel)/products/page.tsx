import { ProductsManager } from "@/components/admin/ProductsManager";
import { adminListCategories } from "@/lib/admin-data";
import { translationEnabled } from "@/lib/translate";

export default async function AdminProductsPage() {
  return <ProductsManager categories={await adminListCategories()} translateEnabled={translationEnabled()} />;
}

export const dynamic = "force-dynamic";
