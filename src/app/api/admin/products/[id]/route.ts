import { NextResponse } from "next/server";
import { adminDeleteProduct, adminGetProduct, adminUpdateProduct } from "@/lib/admin-data";
import { productInput, productPatch } from "@/lib/admin-schema";
import { adminRoute, bad, readBody } from "@/lib/admin-route";
import { fillMissingEnglish } from "@/lib/product-translate";
import { revalidateCatalog } from "@/lib/revalidate";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminRoute<Ctx>(async (_req, { params }) => {
  const product = await adminGetProduct((await params).id);
  return product ? NextResponse.json({ product }) : NextResponse.json({ error: "not_found" }, { status: 404 });
});

/** Full save ({ product, autoTranslate }) or inline patch ({ patch }). */
export const PATCH = adminRoute<Ctx>(async (request, { params }) => {
  const { id } = await params;
  const before = await adminGetProduct(id);
  if (!before) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = (await readBody(request)) as { product?: unknown; patch?: unknown; autoTranslate?: boolean } | null;
  let product;
  if (body?.product) {
    const parsed = productInput.safeParse(body.product);
    if (!parsed.success) return bad(parsed.error.issues);
    const input = body.autoTranslate === false ? parsed.data : await fillMissingEnglish(parsed.data).catch(() => parsed.data);
    product = await adminUpdateProduct(id, input);
  } else {
    const parsed = productPatch.safeParse(body?.patch);
    if (!parsed.success) return bad(parsed.error.issues);
    product = await adminUpdateProduct(id, parsed.data);
  }
  revalidateCatalog([before.slug, product.slug]);
  return NextResponse.json({ product });
});

export const DELETE = adminRoute<Ctx>(async (_req, { params }) => {
  const removed = await adminDeleteProduct((await params).id);
  revalidateCatalog(removed ? [removed.slug] : []);
  return NextResponse.json({ ok: true });
});
