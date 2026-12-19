import { NextResponse } from "next/server";
import { z } from "zod";
import { adminRoute, bad, readBody } from "@/lib/admin-route";
import { applyRestore, backupFile, planRestore } from "@/lib/backup";
import { revalidateCatalog } from "@/lib/revalidate";

const body = z.object({
  file: backupFile,
  include_orders: z.boolean().default(false),
  /** false → preview only (nothing written); true → restore. */
  confirm: z.boolean().default(false),
});

/**
 * POST { file, include_orders, confirm }. Always validates and re-plans against the live DB;
 * writes only when confirm is true AND the plan has no blocking conflicts.
 */
export const POST = adminRoute(async (request) => {
  const parsed = body.safeParse(await readBody(request));
  if (!parsed.success) return bad(parsed.error.issues.slice(0, 10));
  const { file, include_orders, confirm } = parsed.data;
  const plan = await planRestore(file, include_orders);
  if (!confirm) return NextResponse.json({ plan });
  if (plan.conflicts.length) return NextResponse.json({ error: "conflicts", plan }, { status: 409 });
  await applyRestore(file, include_orders);
  revalidateCatalog(file.data.products.map((p) => p.slug));
  return NextResponse.json({ restored: true, plan });
});

export const dynamic = "force-dynamic";
