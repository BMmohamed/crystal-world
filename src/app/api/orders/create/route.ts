import { NextResponse } from "next/server";
import { createOrderInput } from "@/lib/order-schema";
import { buildWhatsAppText, createVerifiedOrder, trackingUrl } from "@/lib/orders";
import { getStoreSettings } from "@/lib/catalog";
import { orderErrorResponse, parseJson } from "@/lib/api";
import { whatsappUrl } from "@/lib/utils";

export async function POST(request: Request) {
  const parsed = await parseJson(request, createOrderInput);
  if ("error" in parsed) return parsed.error;
  try {
    const { order, edit_token } = await createVerifiedOrder(parsed.data);
    const settings = await getStoreSettings();
    return NextResponse.json({
      invoice_code: order.invoice_code,
      edit_token,
      total_usd: order.total_usd,
      total_syp: order.total_syp,
      exchange_rate: order.exchange_rate_snapshot,
      whatsapp_url: whatsappUrl(settings.whatsapp_number, buildWhatsAppText(order, edit_token)),
      tracking_url: trackingUrl(order.invoice_code, edit_token),
    });
  } catch (err) {
    return orderErrorResponse(err);
  }
}
