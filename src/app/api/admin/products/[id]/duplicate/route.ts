import { NextResponse } from "next/server";
import { adminDuplicateProduct } from "@/lib/admin-data";
import { adminRoute } from "@/lib/admin-route";
import { revalidateCatalog } from "@/lib/revalidate";

export const POST = adminRoute<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const product = await adminDuplicateProduct((await params).id);
  revalidateCatalog();
  return NextResponse.json({ product }, { status: 201 });
});
