import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { OrderError, getOrderByToken } from "./orders";
import { getStoreSettings } from "./catalog";
import { buildLockedInquiryText } from "./whatsapp";
import { whatsappUrl } from "./utils";

export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<{ data: T } | { error: NextResponse }> {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return { error: NextResponse.json({ error: "invalid_request", issues: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 }) };
  }
  return { data: parsed.data };
}

const STATUS: Record<OrderError["code"], number> = {
  not_found: 404,
  invalid_token: 404,
  invalid_item: 422,
  out_of_stock: 409,
  locked: 409,
  server: 500,
};

export function orderErrorResponse(err: unknown): NextResponse {
  if (err instanceof OrderError) {
    // Unexpected database/RPC failures must reach the server logs (the client only gets the code).
    if (err.code === "server") console.error("[orders]", err.message);
    const detail = err.code === "out_of_stock" ? err.message : undefined;
    return NextResponse.json({ error: err.code, detail }, { status: STATUS[err.code] });
  }
  console.error("[orders]", err);
  return NextResponse.json({ error: "server" }, { status: 500 });
}

/**
 * The order left "pending" (e.g. the merchant confirmed it while the customer was editing).
 * Returns the fresh order so the page can show its real status, plus a direct WhatsApp link.
 */
export async function lockedResponse(code: string, token: string): Promise<NextResponse> {
  const [order, settings] = await Promise.all([getOrderByToken(code, token).catch(() => null), getStoreSettings()]);
  return NextResponse.json(
    { error: "locked", order, whatsapp_url: whatsappUrl(settings.whatsapp_number, buildLockedInquiryText(code)) },
    { status: STATUS.locked },
  );
}
