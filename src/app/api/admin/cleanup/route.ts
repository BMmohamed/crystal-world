import { NextResponse } from "next/server";
import { adminCleanupStaleOrders } from "@/lib/admin-data";
import { adminRoute, readBody } from "@/lib/admin-route";

/** Cancels pending orders older than `days` (default 7). */
export const POST = adminRoute(async (request) => {
  const body = (await readBody(request)) as { days?: number } | null;
  const days = Math.min(90, Math.max(1, Math.floor(Number(body?.days ?? 7)) || 7));
  return NextResponse.json({ cancelled: await adminCleanupStaleOrders(days) });
});
