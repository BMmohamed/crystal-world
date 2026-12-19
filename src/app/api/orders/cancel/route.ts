import { NextResponse } from "next/server";
import { orderTokenInput } from "@/lib/order-schema";
import { OrderError, cancelPendingOrder } from "@/lib/orders";
import { getStoreSettings } from "@/lib/catalog";
import { lockedResponse, orderErrorResponse, parseJson } from "@/lib/api";
import { buildCancelText } from "@/lib/whatsapp";
import { whatsappUrl } from "@/lib/utils";

export async function POST(request: Request) {
  const parsed = await parseJson(request, orderTokenInput);
  if ("error" in parsed) return parsed.error;
  const { invoice_code, edit_token } = parsed.data;
  try {
    const order = await cancelPendingOrder(invoice_code, edit_token);
    const settings = await getStoreSettings();
    return NextResponse.json({ order, whatsapp_url: whatsappUrl(settings.whatsapp_number, buildCancelText(order)) });
  } catch (err) {
    if (err instanceof OrderError && err.code === "locked") return lockedResponse(invoice_code, edit_token);
    return orderErrorResponse(err);
  }
}
