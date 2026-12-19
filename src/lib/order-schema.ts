import { z } from "zod";
import { GOVERNORATE_VALUES } from "./governorates";

export const orderItemInput = z.object({
  product_id: z.string().min(1).max(64),
  color_name_ar: z.string().max(60).nullable().optional(),
  variant_label_ar: z.string().max(60).nullable().optional(),
  quantity: z.number().int().min(1).max(99),
});

const delivery = {
  customer_name: z.string().trim().min(2).max(80),
  governorate: z.enum(GOVERNORATE_VALUES),
  address: z.string().trim().min(5).max(300),
  notes: z.string().trim().max(500).nullable().optional(),
};

/** The ONLY shape the client may send. Prices and totals are never accepted. */
export const createOrderInput = z.object({
  ...delivery,
  display_currency: z.enum(["USD", "SYP"]),
  locale: z.enum(["ar", "en"]),
  items: z.array(orderItemInput).min(1).max(50),
});

export const updateOrderInput = z.object({
  invoice_code: z.string().regex(/^CRY-\d{4,}$/),
  edit_token: z.string().uuid(),
  ...delivery,
  items: z.array(orderItemInput).min(1).max(50),
});

export const orderTokenInput = z.object({
  invoice_code: z.string().regex(/^CRY-\d{4,}$/),
  edit_token: z.string().uuid(),
});

export type CreateOrderInput = z.infer<typeof createOrderInput>;
export type UpdateOrderInput = z.infer<typeof updateOrderInput>;
export type OrderItemInput = z.infer<typeof orderItemInput>;
