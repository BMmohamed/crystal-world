import type { Order, OrderItem } from "@/types/store";
import { formatSyp, formatUsd } from "./currency";

/**
 * WhatsApp message texts (Arabic — store staff read Arabic). Pure: safe on client and server.
 *
 * Every emoji and typographic symbol is a Unicode escape, never a pasted glyph, so no editor or
 * encoding step can corrupt it; only long-supported emoji are used so they render on WhatsApp
 * Web, iOS and Android without "\u{FFFD}" boxes.
 */
const E = {
  order: "\u{1F6CD}\u{FE0F}", // shopping bags
  updated: "\u{270F}\u{FE0F}", // pencil
  cancelled: "\u{274C}", // cross mark
  changes: "\u{1F504}", // arrows (refresh)
  name: "\u{1F464}", // bust in silhouette
  governorate: "\u{1F4CD}", // round pushpin
  address: "\u{1F3E0}", // house
  notes: "\u{1F4DD}", // memo
  link: "\u{1F517}", // link
} as const;
const DASH = "\u2014"; // em dash
const DOT = "\u00B7"; // middle dot
const BULLET = "\u2022";

type InvoiceOrder = Pick<
  Order,
  "invoice_code" | "items" | "total_usd" | "total_syp" | "exchange_rate_snapshot" | "customer_name" | "governorate" | "address" | "notes"
>;

const options = (it: Pick<OrderItem, "color_name_ar" | "variant_label_ar">) =>
  [it.color_name_ar, it.variant_label_ar].filter(Boolean).join(` ${DOT} `);
const itemName = (it: OrderItem) => `${it.name_ar}${options(it) ? ` (${options(it)})` : ""}`;

function itemLines(items: OrderItem[]): string[] {
  return items.flatMap((it, i) => [
    `${i + 1}. ${itemName(it)}`,
    `   ${it.sku ? `SKU: ${it.sku} ${DOT} ` : ""}${it.quantity} \u00D7 ${formatUsd(it.unit_price_usd)} = ${formatUsd(it.line_total_usd)}`,
  ]);
}

function totalLines(order: InvoiceOrder, label: string): string[] {
  return [
    `${label}: ${formatUsd(order.total_usd)} / ${formatSyp(order.total_syp, "ar")}`,
    `سعر الصرف: 1$ = ${order.exchange_rate_snapshot.toLocaleString("en-US")} ل.س`,
  ];
}

function deliveryLines(order: InvoiceOrder): string[] {
  const lines = [
    `${E.name} الاسم: ${order.customer_name}`,
    `${E.governorate} المحافظة: ${order.governorate}`,
    `${E.address} العنوان: ${order.address}`,
  ];
  if (order.notes) lines.push(`${E.notes} ملاحظات: ${order.notes}`);
  return lines;
}

/** New order (or the admin "compare invoice" view). */
export function buildInvoiceText(order: InvoiceOrder, { trackingUrl }: { trackingUrl?: string } = {}): string {
  const lines = [`${E.order} طلب جديد ${DASH} ${order.invoice_code}`, "", ...itemLines(order.items), "", ...totalLines(order, "الإجمالي"), "", ...deliveryLines(order)];
  if (trackingUrl) lines.push("", `${E.link} تتبع الطلب: ${trackingUrl}`);
  return lines.join("\n");
}

/** Customer edited a pending order: change summary, then the full server-verified invoice. */
export function buildUpdateText(order: InvoiceOrder, changes: string[], { trackingUrl }: { trackingUrl?: string } = {}): string {
  const lines = [
    `${E.updated} تعديل على الطلب ${DASH} ${order.invoice_code}`,
    "",
    `${E.changes} ملخص التعديلات:`,
    ...(changes.length ? changes.map((c) => `${BULLET} ${c}`) : [`${BULLET} لا تغييرات (إعادة إرسال للطلب الحالي)`]),
    "",
    "الطلب بعد التعديل:",
    ...itemLines(order.items),
    "",
    ...totalLines(order, "الإجمالي الجديد"),
    "",
    ...deliveryLines(order),
  ];
  if (trackingUrl) lines.push("", `${E.link} تتبع الطلب: ${trackingUrl}`);
  return lines.join("\n");
}

/** Customer cancelled a pending order. Uses no street address (closed orders mask it). */
export function buildCancelText(order: Pick<Order, "invoice_code" | "items" | "total_usd" | "total_syp" | "customer_name" | "governorate">): string {
  return [
    `${E.cancelled} إلغاء الطلب ${DASH} ${order.invoice_code}`,
    "",
    "قام العميل بإلغاء هذا الطلب من صفحة تتبع الطلب.",
    "",
    `${E.name} الاسم: ${order.customer_name}`,
    `${E.governorate} المحافظة: ${order.governorate}`,
    `المنتجات: ${order.items.map((it) => `${it.quantity}\u00D7 ${itemName(it)}`).join("\u060C ")}`,
    `الإجمالي الملغى: ${formatUsd(order.total_usd)} / ${formatSyp(order.total_syp, "ar")}`,
  ].join("\n");
}

const lineKey = (it: Pick<OrderItem, "product_id" | "color_name_ar" | "variant_label_ar">) =>
  `${it.product_id}|${it.color_name_ar ?? ""}|${it.variant_label_ar ?? ""}`;

/** Human-readable Arabic summary of what changed between two versions of an order. */
export function describeChanges(before: InvoiceOrder, after: InvoiceOrder): string[] {
  const changes: string[] = [];
  const sum = (items: OrderItem[]) => {
    const m = new Map<string, { item: OrderItem; qty: number }>();
    for (const it of items) {
      const k = lineKey(it);
      const prev = m.get(k);
      m.set(k, { item: it, qty: (prev?.qty ?? 0) + it.quantity });
    }
    return m;
  };
  const a = sum(before.items);
  const b = sum(after.items);
  for (const [k, { item, qty }] of b) {
    const old = a.get(k);
    if (!old) changes.push(`أُضيف: ${itemName(item)} \u00D7 ${qty}`);
    else if (old.qty !== qty) changes.push(`تغيّرت الكمية: ${itemName(item)} من ${old.qty} إلى ${qty}`);
  }
  for (const [k, { item }] of a) if (!b.has(k)) changes.push(`حُذف: ${itemName(item)}`);
  if (before.customer_name !== after.customer_name) changes.push(`تغيّر الاسم إلى: ${after.customer_name}`);
  if (before.governorate !== after.governorate) changes.push(`تغيّرت المحافظة: من ${before.governorate} إلى ${after.governorate}`);
  if (before.address !== after.address) changes.push("تم تحديث العنوان التفصيلي");
  if ((before.notes ?? "") !== (after.notes ?? "")) changes.push(after.notes ? "تم تحديث الملاحظات" : "حُذفت الملاحظات");
  if (before.total_usd !== after.total_usd) changes.push(`الإجمالي: من ${formatUsd(before.total_usd)} إلى ${formatUsd(after.total_usd)}`);
  return changes;
}

/** Customer wants to change an order the merchant already locked (confirmed/shipped). */
export function buildLockedInquiryText(code: string): string {
  return `${E.notes} استفسار عن الطلب ${DASH} ${code}\n\nأرغب بتعديل طلبي لكنه أصبح مؤكَّداً من المتجر.`;
}
