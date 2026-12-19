import { NextResponse } from "next/server";
import { adminCreateProduct, adminListProducts } from "@/lib/admin-data";
import { productInput } from "@/lib/admin-schema";
import { adminRoute, bad, readBody } from "@/lib/admin-route";
import { fillMissingEnglish } from "@/lib/product-translate";
import { revalidateCatalog } from "@/lib/revalidate";

export const GET = adminRoute(async (request) => {
  const sp = new URL(request.url).searchParams;
  const stock = sp.get("stock");
  const data = await adminListProducts({
    q: sp.get("q") ?? "",
    cat: sp.get("cat") || null,
    stock: stock === "in" || stock === "out" ? stock : "all",
    untranslated: sp.get("untranslated") === "1",
    page: Number(sp.get("page") ?? 1) || 1,
  });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
});

export const POST = adminRoute(async (request) => {
  const body = (await readBody(request)) as { product?: unknown; autoTranslate?: boolean } | null;
  const parsed = productInput.safeParse(body?.product);
  if (!parsed.success) return bad(parsed.error.issues);
  const input = body?.autoTranslate === false ? parsed.data : await fillMissingEnglish(parsed.data).catch(() => parsed.data);
  const product = await adminCreateProduct(input);
  revalidateCatalog([product.slug]);
  return NextResponse.json({ product }, { status: 201 });
});
