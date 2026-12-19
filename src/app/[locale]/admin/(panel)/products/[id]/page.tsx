import { notFound } from "next/navigation";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { adminGetProduct, adminListCategories } from "@/lib/admin-data";
import { translationEnabled } from "@/lib/translate";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([adminGetProduct(id), adminListCategories()]);
  if (!product) notFound();
  return <ProductEditor key={product.updated_at} product={product} categories={categories} translateEnabled={translationEnabled()} />;
}

export const dynamic = "force-dynamic";
