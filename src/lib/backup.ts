/**
 * Backup format + data access for the admin Backup & Restore section and scripts/backup-local.mjs
 * (both write the same file shape, so a local dump can be restored from the admin UI).
 * Server-only: uses the service-role client; callers are verified admins (adminRoute).
 */
import { z } from "zod";
import { supabaseService } from "./supabase";
import { AdminError } from "./admin-data";

export const BACKUP_FORMAT = "crystal-backup";
export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_TABLES = ["store_settings", "categories", "products", "orders"] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

const uuid = z.string().uuid();
const ts = z.string().min(10); // ISO timestamp as Postgres returns it
const text = z.string().nullable().optional();
const money = z.coerce.number().nonnegative();
const json = z.array(z.record(z.string(), z.unknown())).default([]);

/* Each row schema lists the real columns: unknown keys are dropped, and the trigger-computed
   products.search_text is never restored (Postgres rebuilds it on write). */
const settingsRow = z.object({
  id: z.literal(1),
  store_name_ar: z.string().min(1),
  store_name_en: text,
  announcement_ar: z.string(),
  announcement_en: text,
  hero_badge_ar: z.string(),
  hero_badge_en: text,
  hero_title_ar: z.string(),
  hero_title_en: text,
  logo_url: text,
  hero_image_url: text,
  whatsapp_number: z.string().min(5),
  usd_to_syp_rate: z.coerce.number().positive(),
  default_currency: z.enum(["USD", "SYP"]),
  instagram_url: text,
  facebook_url: text,
});

const categoryRow = z.object({
  id: uuid,
  name_ar: z.string().min(1),
  name_en: text,
  slug: z.string().min(1),
  image_url: text,
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().default(true),
  created_at: ts.optional(),
});

const productRow = z.object({
  id: uuid,
  category_id: uuid.nullable(),
  sku: text,
  name_ar: z.string().min(1),
  name_en: text,
  slug: z.string().min(1),
  subtitle_ar: text,
  subtitle_en: text,
  description_ar: text,
  description_en: text,
  base_price_usd: money,
  compare_at_price_usd: money.nullable().optional(),
  images: z.array(z.string()).default([]),
  colors: json,
  variants: json,
  specs: json,
  in_stock: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().default(0),
  created_at: ts.optional(),
});

const orderRow = z.object({
  id: uuid,
  invoice_code: z.string().regex(/^CRY-\d+$/),
  edit_token: uuid,
  customer_name: z.string().min(1),
  governorate: z.string().min(1),
  address: z.string(),
  notes: text,
  items: z.array(z.record(z.string(), z.unknown())).min(1),
  display_currency: z.enum(["USD", "SYP"]),
  locale: z.enum(["ar", "en"]),
  exchange_rate_snapshot: z.coerce.number().positive(),
  total_usd: money,
  total_syp: money,
  status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]),
  customer_edited_at: ts.nullable().optional(),
  created_at: ts.optional(),
  updated_at: ts.optional(),
});

export const backupFile = z.object({
  format: z.literal(BACKUP_FORMAT),
  schema_version: z.literal(BACKUP_SCHEMA_VERSION),
  exported_at: ts,
  source: z.string().optional(),
  counts: z.record(z.string(), z.number()).optional(),
  data: z.object({
    store_settings: settingsRow.nullable(),
    categories: z.array(categoryRow),
    products: z.array(productRow),
    orders: z.array(orderRow).default([]),
  }),
});
export type BackupFile = z.infer<typeof backupFile>;

const db = () => {
  try {
    return supabaseService();
  } catch {
    throw new AdminError(503, "Backups need Supabase and SUPABASE_SERVICE_ROLE_KEY on the server (see SETUP.md)");
  }
};

/** Reads every row of a table, 1000 at a time (PostgREST's per-request cap). */
async function readAll(table: BackupTable, orderBy: string): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from(table).select("*").order(orderBy).range(from, from + 999);
    if (error) throw new AdminError(500, `${table}: ${error.message}`);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

export async function buildBackup(): Promise<BackupFile> {
  const [settings, categories, products, orders] = await Promise.all([
    readAll("store_settings", "id"),
    readAll("categories", "sort_order"),
    readAll("products", "created_at"),
    readAll("orders", "created_at"),
  ]);
  const data = { store_settings: settings[0] ?? null, categories, products, orders };
  return {
    format: BACKUP_FORMAT,
    schema_version: BACKUP_SCHEMA_VERSION,
    exported_at: new Date().toISOString(),
    source: "admin",
    counts: { categories: categories.length, products: products.length, orders: orders.length },
    // Raw rows as stored (includes search_text etc.); restore re-validates and strips extras.
    data: data as unknown as BackupFile["data"],
  };
}

export const backupFilename = (date = new Date()) => `crystal-backup-${date.toISOString().slice(0, 10)}.json`;

/* ---------------------------------- CSV ---------------------------------- */

const csvCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** UTF-8 with BOM so Microsoft Excel opens the Arabic columns correctly. */
export async function buildProductsCsv(): Promise<string> {
  const [products, categories] = await Promise.all([readAll("products", "sort_order"), readAll("categories", "sort_order")]);
  const catName = new Map(categories.map((c) => [c.id as string, c.name_ar as string]));
  const header = ["SKU", "الاسم بالعربية", "Name (EN)", "القسم", "السعر الأساسي USD", "متوفر", "فعّال", "عدد الخيارات", "عدد الألوان", "Slug", "روابط الصور"];
  const rows = products.map((p) => [
    p.sku,
    p.name_ar,
    p.name_en,
    p.category_id ? catName.get(p.category_id as string) ?? "" : "",
    Number(p.base_price_usd),
    p.in_stock ? "نعم" : "لا",
    p.is_active ? "نعم" : "لا",
    Array.isArray(p.variants) ? p.variants.length : 0,
    Array.isArray(p.colors) ? p.colors.length : 0,
    p.slug,
    Array.isArray(p.images) ? (p.images as string[]).join(" | ") : "",
  ]);
  return "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/* -------------------------------- Restore -------------------------------- */

export interface RestorePlan {
  exported_at: string;
  include_orders: boolean;
  tables: Record<"categories" | "products" | "orders", { total: number; update: number; insert: number }>;
  settings: boolean;
  /** Blocking problems: a slug/SKU/invoice already used by a DIFFERENT row, or a product pointing at a missing category. */
  conflicts: string[];
}

async function existing(table: BackupTable, cols: string): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from(table).select(cols).range(from, from + 999);
    if (error) throw new AdminError(500, `${table}: ${error.message}`);
    out.push(...((data ?? []) as unknown as Record<string, unknown>[]));
    if (!data || data.length < 1000) return out;
  }
}

/** Compares the file with the live database without writing anything. */
export async function planRestore(file: BackupFile, includeOrders: boolean): Promise<RestorePlan> {
  const [cats, prods, ords] = await Promise.all([
    existing("categories", "id, slug"),
    existing("products", "id, slug, sku"),
    includeOrders ? existing("orders", "id, invoice_code") : Promise.resolve([]),
  ]);
  const conflicts: string[] = [];

  const check = (label: string, rows: Record<string, unknown>[], live: Record<string, unknown>[], keys: string[]) => {
    const liveIds = new Set(live.map((r) => r.id));
    for (const key of keys) {
      const owner = new Map(live.filter((r) => r[key] != null).map((r) => [r[key], r.id]));
      const seen = new Map<unknown, unknown>();
      for (const r of rows) {
        const v = r[key];
        if (v == null || v === "") continue;
        if (seen.has(v) && seen.get(v) !== r.id) conflicts.push(`${label}: «${v}» مكرر داخل الملف`);
        seen.set(v, r.id);
        const o = owner.get(v);
        if (o && o !== r.id) conflicts.push(`${label}: «${v}» مستخدم حالياً لعنصر آخر في قاعدة البيانات`);
      }
    }
    const update = rows.filter((r) => liveIds.has(r.id)).length;
    return { total: rows.length, update, insert: rows.length - update };
  };

  const categories = check("قسم", file.data.categories, cats, ["slug"]);
  const products = check("منتج", file.data.products, prods, ["slug", "sku"]);
  const orders = includeOrders ? check("طلب", file.data.orders, ords, ["invoice_code"]) : { total: 0, update: 0, insert: 0 };

  const knownCats = new Set([...cats.map((c) => c.id), ...file.data.categories.map((c) => c.id)]);
  const orphans = file.data.products.filter((p) => p.category_id && !knownCats.has(p.category_id));
  if (orphans.length) conflicts.push(`${orphans.length} منتج يشير إلى قسم غير موجود (مثال: ${orphans[0].slug})`);

  return {
    exported_at: file.exported_at,
    include_orders: includeOrders,
    settings: file.data.store_settings !== null,
    tables: { categories, products, orders },
    conflicts: [...new Set(conflicts)].slice(0, 30),
  };
}

async function upsertChunks(table: BackupTable, rows: object[]): Promise<void> {
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await db().from(table).upsert(rows.slice(i, i + 200), { onConflict: "id" });
    if (error) throw new AdminError(error.code === "23505" ? 409 : 500, `${table}: ${error.message}`);
  }
}

/**
 * Upserts by id (ids and slugs are kept as in the file). Nothing is deleted: rows that exist
 * only in the database stay. Order: settings → categories → products (FK) → orders.
 */
export async function applyRestore(file: BackupFile, includeOrders: boolean): Promise<void> {
  if (file.data.store_settings) await upsertChunks("store_settings", [file.data.store_settings]);
  await upsertChunks("categories", file.data.categories);
  await upsertChunks("products", file.data.products);
  if (includeOrders && file.data.orders.length) {
    await upsertChunks("orders", file.data.orders);
    // Keep CRY- numbering ahead of any restored invoice.
    const { error } = await db().rpc("sync_invoice_sequence");
    if (error) throw new AdminError(500, `sync_invoice_sequence: ${error.message}`);
  }
}
