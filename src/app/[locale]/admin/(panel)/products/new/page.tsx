import { ProductEditor } from "@/components/admin/ProductEditor";
import { adminListCategories } from "@/lib/admin-data";
import { translationEnabled } from "@/lib/translate";

export default async function NewProductPage() {
  return <ProductEditor product={null} categories={await adminListCategories()} translateEnabled={translationEnabled()} />;
}

export const dynamic = "force-dynamic";
