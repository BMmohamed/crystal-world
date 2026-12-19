import { NextResponse } from "next/server";
import { orderTokenInput } from "@/lib/order-schema";
import { getOrderByToken } from "@/lib/orders";
import { orderErrorResponse, parseJson } from "@/lib/api";

/** POST (token in the body, never in logs/query strings) → the order with server-verified totals. */
export async function POST(request: Request) {
  const parsed = await parseJson(request, orderTokenInput);
  if ("error" in parsed) return parsed.error;
  try {
    const order = await getOrderByToken(parsed.data.invoice_code, parsed.data.edit_token);
    return NextResponse.json({ order }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return orderErrorResponse(err);
  }
}
