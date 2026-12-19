/**
 * Verified order flow. With Supabase configured every call goes through the
 * security-definer RPCs in supabase/migrations/002_order_rpcs.sql. Without it,
 * an in-memory store reproduces the same rules for LOCAL development only;
 * on Vercel it refuses (assertDemoAllowed) instead of taking orders in memory.
 * Either way the client never supplies a price or a total.
 */
import type { Order, OrderItem } from "@/types/store";
import type { CreateOrderInput, OrderItemInput, UpdateOrderInput } from "./order-schema";
import { assertDemoAllowed, isSupabaseConfigured, supabasePublic } from "./supabase";
import { mockProducts } from "@/data/mock/products";
import { mockSettings } from "@/data/mock/settings";
import { usdToSyp } from "./currency";
import { buildInvoiceText, buildUpdateText, describeChanges } from "./whatsapp";

export class OrderError extends Error {
  constructor(
    public code: "not_found" | "invalid_item" | "out_of_stock" | "locked" | "invalid_token" | "server",
    message?: string,
  ) {
    super(message ?? code);
  }
}

export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return raw.replace(/\/$/, "");
}

export function trackingUrl(code: string, token: string): string {
  return `${siteUrl()}/order/${code}?token=${token}`;
}

export function buildWhatsAppText(order: Order, token: string): string {
  return buildInvoiceText(order, { trackingUrl: trackingUrl(order.invoice_code, token) });
}

/** Update message: what changed (server-side diff of the saved versions) plus the new verified invoice. */
export function buildUpdateWhatsAppText(before: Order, after: Order, token: string): string {
  return buildUpdateText(after, describeChanges(before, after), { trackingUrl: trackingUrl(after.invoice_code, token) });
}

/* ------------------------------------------------------------------ */
/* Supabase-backed (production)                                        */
/* ------------------------------------------------------------------ */

function mapRpcError(message: string): OrderError {
  const known = ["not_found", "invalid_item", "out_of_stock", "locked", "invalid_token"] as const;
  const code = known.find((k) => message.includes(k));
  const detail = code === "out_of_stock" ? message.split("out_of_stock:")[1]?.trim() : undefined;
  return new OrderError(code ?? "server", detail ?? message);
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabasePublic().rpc(fn, args);
  if (error) throw mapRpcError(error.message);
  return data as T;
}

/* ------------------------------------------------------------------ */
/* In-memory (development without Supabase)                            */
/* ------------------------------------------------------------------ */

interface MemOrder extends Order {
  edit_token: string;
}
const mem = (globalThis as unknown as { __crystalOrders?: { seq: number; orders: Map<string, MemOrder> } }).__crystalOrders ??
  ((globalThis as unknown as { __crystalOrders: { seq: number; orders: Map<string, MemOrder> } }).__crystalOrders = {
    seq: 1000,
    orders: new Map(),
  });

function memGuard(): void {
  try {
    assertDemoAllowed();
  } catch {
    throw new OrderError("server", "not_configured");
  }
}

function priceItems(items: OrderItemInput[]): OrderItem[] {
  return items.map((input) => {
    const p = mockProducts.find((x) => x.id === input.product_id && x.is_active);
    if (!p) throw new OrderError("invalid_item");
    if (!p.in_stock) throw new OrderError("out_of_stock", p.name_ar);
    const color = input.color_name_ar ? p.colors.find((c) => c.name_ar === input.color_name_ar) : null;
    const variant = input.variant_label_ar ? p.variants.find((v) => v.label_ar === input.variant_label_ar) : null;
    if (input.color_name_ar && !color) throw new OrderError("invalid_item");
    if (input.variant_label_ar && !variant) throw new OrderError("invalid_item");
    if (p.colors.length > 0 && !color) throw new OrderError("invalid_item");
    if (p.variants.length > 0 && !variant) throw new OrderError("invalid_item");
    if ((color && !color.in_stock) || (variant && !variant.in_stock)) throw new OrderError("out_of_stock", p.name_ar);
    const unit = variant?.price_usd ?? p.base_price_usd;
    return {
      product_id: p.id,
      slug: p.slug,
      sku: p.sku,
      name_ar: p.name_ar,
      name_en: p.name_en,
      image: p.images[0] ?? null,
      color_name_ar: color?.name_ar ?? null,
      color_name_en: color?.name_en ?? null,
      variant_label_ar: variant?.label_ar ?? null,
      variant_label_en: variant?.label_en ?? null,
      unit_price_usd: unit,
      quantity: input.quantity,
      line_total_usd: Math.round(unit * input.quantity * 100) / 100,
    };
  });
}

function totals(items: OrderItem[], rate: number) {
  const total_usd = Math.round(items.reduce((s, i) => s + i.line_total_usd, 0) * 100) / 100;
  return { total_usd, total_syp: usdToSyp(total_usd, rate) };
}

function memGet(code: string, token: string): MemOrder {
  const o = mem.orders.get(code);
  if (!o) throw new OrderError("not_found");
  if (o.edit_token !== token) throw new OrderError("invalid_token");
  return o;
}

/** Same rule as public.order_public_json: closed orders stop exposing the street address. */
const isClosed = (status: Order["status"]) => status === "delivered" || status === "cancelled";

function strip(o: MemOrder): Order {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { edit_token, ...rest } = o;
  return isClosed(rest.status) ? { ...rest, address: "", notes: null, address_masked: true } : rest;
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export async function createVerifiedOrder(input: CreateOrderInput): Promise<{ order: Order; edit_token: string }> {
  if (isSupabaseConfigured()) {
    return rpc("create_verified_order", { payload: input });
  }
  memGuard();
  const items = priceItems(input.items);
  const rate = mockSettings.usd_to_syp_rate;
  const now = new Date().toISOString();
  mem.seq += 1;
  const order: MemOrder = {
    id: crypto.randomUUID(),
    invoice_code: `CRY-${mem.seq}`,
    edit_token: crypto.randomUUID(),
    customer_name: input.customer_name,
    governorate: input.governorate,
    address: input.address,
    notes: input.notes ?? null,
    items,
    display_currency: input.display_currency,
    locale: input.locale,
    exchange_rate_snapshot: rate,
    ...totals(items, rate),
    status: "pending",
    created_at: now,
    updated_at: now,
  };
  mem.orders.set(order.invoice_code, order);
  return { order: strip(order), edit_token: order.edit_token };
}

export async function getOrderByToken(code: string, token: string): Promise<Order> {
  if (isSupabaseConfigured()) return rpc("get_order_by_token", { p_code: code, p_token: token });
  memGuard();
  return strip(memGet(code, token));
}

export async function updatePendingOrder(input: UpdateOrderInput): Promise<Order> {
  if (isSupabaseConfigured()) return rpc("update_pending_order", { payload: input });
  memGuard();
  const o = memGet(input.invoice_code, input.edit_token);
  if (o.status !== "pending") throw new OrderError("locked");
  const items = priceItems(input.items);
  Object.assign(o, {
    customer_name: input.customer_name,
    governorate: input.governorate,
    address: input.address,
    notes: input.notes ?? null,
    items,
    ...totals(items, o.exchange_rate_snapshot),
    updated_at: new Date().toISOString(),
    customer_edited_at: new Date().toISOString(),
  });
  return strip(o);
}

export async function cancelPendingOrder(code: string, token: string): Promise<Order> {
  if (isSupabaseConfigured()) return rpc("cancel_pending_order", { p_code: code, p_token: token });
  memGuard();
  const o = memGet(code, token);
  if (o.status !== "pending") throw new OrderError("locked");
  o.status = "cancelled";
  o.updated_at = new Date().toISOString();
  return strip(o);
}

/** Dev-only view for the admin dashboard when Supabase is not configured. */
export function memOrders(): Order[] {
  return [...mem.orders.values()].map(strip).sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export function memSetStatus(code: string, status: Order["status"]): void {
  const o = mem.orders.get(code);
  if (o) {
    o.status = status;
    o.updated_at = new Date().toISOString();
  }
}
