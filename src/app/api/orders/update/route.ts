import { NextResponse } from "next/server";
import { updateOrderInput } from "@/lib/order-schema";
import { OrderError, buildUpdateWhatsAppText, getOrderByToken, updatePendingOrder } from "@/lib/orders";
import { getStoreSettings } from "@/lib/catalog";
import { lockedResponse, orderErrorResponse, parseJson } from "@/lib/api";
import { whatsappUrl } from "@/lib/utils";

export async function POST(request: Request) {
  const parsed = await parseJson(request, updateOrderInput);
  if ("error" in parsed) return parsed.error;
  const { invoice_code, edit_token } = parsed.data;
  try {
    // The saved version, so the WhatsApp summary describes the real server-side change.
    const before = await getOrderByToken(invoice_code, edit_token);
    const order = await updatePendingOrder(parsed.data);
    const settings = await getStoreSettings();
    return NextResponse.json({
      order,
      whatsapp_url: whatsappUrl(settings.whatsapp_number, buildUpdateWhatsAppText(before, order, edit_token)),
    });
  } catch (err) {
    if (err instanceof OrderError && err.code === "locked") return lockedResponse(invoice_code, edit_token);
    return orderErrorResponse(err);
  }
}
