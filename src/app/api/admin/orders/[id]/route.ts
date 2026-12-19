import { NextResponse } from "next/server";
import { adminSetOrderStatus } from "@/lib/admin-data";
import { orderStatusInput } from "@/lib/admin-schema";
import { adminRoute, bad, readBody } from "@/lib/admin-route";

export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (request, { params }) => {
  const parsed = orderStatusInput.safeParse(await readBody(request));
  if (!parsed.success) return bad(parsed.error.issues);
  await adminSetOrderStatus((await params).id, parsed.data.status);
  return NextResponse.json({ ok: true });
});
