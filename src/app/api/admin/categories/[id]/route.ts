import { NextResponse } from "next/server";
import { adminDeleteCategory, adminSaveCategory } from "@/lib/admin-data";
import { categoryInput } from "@/lib/admin-schema";
import { adminRoute, bad, readBody } from "@/lib/admin-route";
import { revalidateCatalog } from "@/lib/revalidate";
import { translateFields, translationEnabled } from "@/lib/translate";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = adminRoute<Ctx>(async (request, { params }) => {
  const body = (await readBody(request)) as { category?: unknown; autoTranslate?: boolean } | null;
  const parsed = categoryInput.safeParse(body?.category);
  if (!parsed.success) return bad(parsed.error.issues);
  const input = { ...parsed.data };
  if (body?.autoTranslate !== false && !input.name_en && translationEnabled()) {
    input.name_en = (await translateFields({ name: input.name_ar }).catch(() => ({}) as Record<string, string>)).name ?? null;
  }
  const category = await adminSaveCategory((await params).id, input);
  revalidateCatalog();
  return NextResponse.json({ category });
});

export const DELETE = adminRoute<Ctx>(async (_req, { params }) => {
  await adminDeleteCategory((await params).id);
  revalidateCatalog();
  return NextResponse.json({ ok: true });
});
