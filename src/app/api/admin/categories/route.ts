import { NextResponse } from "next/server";
import { adminListCategories, adminSaveCategory } from "@/lib/admin-data";
import { categoryInput } from "@/lib/admin-schema";
import { adminRoute, bad, readBody } from "@/lib/admin-route";
import { revalidateCatalog } from "@/lib/revalidate";
import { translateFields, translationEnabled } from "@/lib/translate";

export const GET = adminRoute(async () => NextResponse.json({ categories: await adminListCategories() }));

export const POST = adminRoute(async (request) => {
  const body = (await readBody(request)) as { category?: unknown; autoTranslate?: boolean } | null;
  const parsed = categoryInput.safeParse(body?.category);
  if (!parsed.success) return bad(parsed.error.issues);
  const input = { ...parsed.data };
  if (body?.autoTranslate !== false && !input.name_en && translationEnabled()) {
    input.name_en = (await translateFields({ name: input.name_ar }).catch(() => ({}) as Record<string, string>)).name ?? null;
  }
  const category = await adminSaveCategory(null, input);
  revalidateCatalog();
  return NextResponse.json({ category }, { status: 201 });
});
