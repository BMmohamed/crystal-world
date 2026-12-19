import { NextResponse } from "next/server";
import { adminGetProduct, adminListProducts, adminUpdateProduct } from "@/lib/admin-data";
import { productInput } from "@/lib/admin-schema";
import { adminRoute, readBody } from "@/lib/admin-route";
import { fillMissingEnglish } from "@/lib/product-translate";
import { revalidateCatalog } from "@/lib/revalidate";
import { translationEnabled } from "@/lib/translate";

/**
 * Bulk auto-translate, one small batch per call so the client can show progress:
 * POST {} → { ids } of untranslated products; POST { id } → translates that one.
 */
export const POST = adminRoute(async (request) => {
  if (!translationEnabled()) return NextResponse.json({ error: "translation_disabled" }, { status: 503 });
  const body = (await readBody(request)) as { id?: string } | null;
  if (!body?.id) {
    const ids: string[] = [];
    for (let page = 1; page <= 40; page++) {
      const res = await adminListProducts({ untranslated: true, page });
      ids.push(...res.items.map((p) => p.id));
      if (res.items.length < res.pageSize) break;
    }
    return NextResponse.json({ ids });
  }
  const product = await adminGetProduct(body.id);
  if (!product) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const parsed = productInput.safeParse(product);
  if (!parsed.success) return NextResponse.json({ error: "invalid_product" }, { status: 422 });
  const translated = await fillMissingEnglish(parsed.data);
  const saved = await adminUpdateProduct(product.id, translated);
  revalidateCatalog([saved.slug]);
  return NextResponse.json({ id: saved.id, name_en: saved.name_en });
});
