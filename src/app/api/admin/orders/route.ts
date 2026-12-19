import { NextResponse } from "next/server";
import type { OrderStatus } from "@/types/store";
import { adminListOrders } from "@/lib/admin-data";
import { adminRoute } from "@/lib/admin-route";

const STATUSES: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export const GET = adminRoute(async (request) => {
  const sp = new URL(request.url).searchParams;
  const status = sp.get("status") as OrderStatus | null;
  const data = await adminListOrders({
    q: sp.get("q") ?? "",
    status: status && STATUSES.includes(status) ? status : null,
    page: Number(sp.get("page") ?? 1) || 1,
  });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
});
