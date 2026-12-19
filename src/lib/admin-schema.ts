import { z } from "zod";

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null));

export const colorSchema = z.object({
  name_ar: z.string().trim().min(1).max(40),
  name_en: optText(40),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  in_stock: z.boolean(),
});

export const variantSchema = z.object({
  label_ar: z.string().trim().min(1).max(40),
  label_en: optText(40),
  detail_ar: optText(60),
  detail_en: optText(60),
  price_usd: z.number().min(0).max(1_000_000),
  in_stock: z.boolean(),
});

export const specSchema = z.object({
  label_ar: z.string().trim().min(1).max(60),
  label_en: optText(60),
  value_ar: z.string().trim().min(1).max(200),
  value_en: optText(200),
});

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug: lowercase letters, digits and dashes");

export const productInput = z.object({
  category_id: z.string().min(1).nullable(),
  sku: optText(40),
  name_ar: z.string().trim().min(2).max(160),
  name_en: optText(160),
  slug: slugSchema,
  subtitle_ar: optText(120),
  subtitle_en: optText(120),
  description_ar: optText(4000),
  description_en: optText(4000),
  base_price_usd: z.number().min(0).max(1_000_000),
  compare_at_price_usd: z.number().min(0).max(1_000_000).nullable().optional().transform((v) => v ?? null),
  images: z.array(z.string().min(1).max(500)).max(12),
  colors: z.array(colorSchema).max(20),
  variants: z.array(variantSchema).max(20),
  specs: z.array(specSchema).max(30),
  in_stock: z.boolean(),
  is_featured: z.boolean(),
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(100000),
});
export type ProductInput = z.infer<typeof productInput>;

/** Inline edits from the products table. */
export const productPatch = productInput.partial();

export const categoryInput = z.object({
  name_ar: z.string().trim().min(2).max(80),
  name_en: optText(80),
  slug: slugSchema,
  image_url: optText(500),
  sort_order: z.number().int().min(0).max(10000),
  is_active: z.boolean(),
});
export type CategoryInput = z.infer<typeof categoryInput>;

export const settingsInput = z.object({
  store_name_ar: z.string().trim().min(2).max(80),
  store_name_en: optText(80),
  announcement_ar: z.string().trim().min(2).max(160),
  announcement_en: optText(160),
  hero_badge_ar: z.string().trim().min(2).max(80),
  hero_badge_en: optText(80),
  hero_title_ar: z.string().trim().min(2).max(120),
  hero_title_en: optText(120),
  logo_url: optText(500),
  hero_image_url: optText(500),
  whatsapp_number: z.string().trim().regex(/^\d{8,15}$/, "international digits only, e.g. 9639XXXXXXXX"),
  usd_to_syp_rate: z.number().positive().max(10_000_000),
  default_currency: z.enum(["USD", "SYP"]),
  instagram_url: optText(300),
  facebook_url: optText(300),
});
export type SettingsInput = z.infer<typeof settingsInput>;

export const orderStatusInput = z.object({
  status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]),
});
