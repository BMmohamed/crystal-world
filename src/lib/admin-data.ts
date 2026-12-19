/**
 * Admin data access. Supabase mode uses the service-role client (callers are
 * verified admins — see admin-auth.ts). Demo mode mutates the in-memory mock
 * catalog so the dashboard can be tried locally without a database.
 */
import type { Category, Order, OrderStatus, Product, StoreSettings } from "@/types/store";
import type { CategoryInput, ProductInput, SettingsInput } from "./admin-schema";
import { isSupabaseConfigured, supabaseService } from "./supabase";
import { mockProducts } from "@/data/mock/products";
import { mockCategories } from "@/data/mock/categories";
import { mockSettings } from "@/data/mock/settings";
import { memOrders, memSetStatus } from "./orders";
import { buildSearchText, normalizeSearch } from "./search";

export const ADMIN_PAGE_SIZE = 25;
const db = () => {
  try {
    return supabaseService();
  } catch {
    throw new AdminError(503, "SUPABASE_SERVICE_ROLE_KEY is missing on the server (see SETUP.md)");
  }
};
const live = () => isSupabaseConfigured();

export class AdminError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function fail(error: { message: string; code?: string } | null): void {
  if (!error) return;
  if (error.code === "23505") throw new AdminError(409, "duplicate: slug or SKU already exists");
  throw new AdminError(500, error.message);
}

const num = (v: unknown) => (v == null ? null : Number(v));
function normalizeProduct(p: Product): Product {
  return {
    ...p,
    base_price_usd: Number(p.base_price_usd),
    compare_at_price_usd: num(p.compare_at_price_usd),
    images: p.images ?? [],
    colors: p.colors ?? [],
    variants: p.variants ?? [],
    specs: p.specs ?? [],
  };
}

/* ------------------------------- Products -------------------------------- */

export interface ProductListQuery {
  q?: string;
  cat?: string | null;
  stock?: "all" | "in" | "out";
  untranslated?: boolean;
  page?: number;
}

export async function adminListProducts(query: ProductListQuery): Promise<{ items: Product[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, query.page ?? 1);
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  const tokens = normalizeSearch(query.q ?? "").split(" ").filter(Boolean);

  if (live()) {
    let req = db().from("products").select("*", { count: "exact" });
    if (query.cat) req = req.eq("category_id", query.cat);
    if (query.stock === "in") req = req.eq("in_stock", true);
    if (query.stock === "out") req = req.eq("in_stock", false);
    if (query.untranslated) req = req.or("name_en.is.null,name_en.eq.");
    for (const t of tokens.slice(0, 6)) req = req.ilike("search_text", `%${t.replace(/[%_]/g, "")}%`);
    const { data, count, error } = await req.order("created_at", { ascending: false }).order("id").range(from, from + ADMIN_PAGE_SIZE - 1);
    fail(error);
    return { items: (data ?? []).map(normalizeProduct), total: count ?? 0, page, pageSize: ADMIN_PAGE_SIZE };
  }

  const all = mockProducts
    .filter((p) => !query.cat || p.category_id === query.cat)
    .filter((p) => query.stock !== "in" || p.in_stock)
    .filter((p) => query.stock !== "out" || !p.in_stock)
    .filter((p) => !query.untranslated || !p.name_en)
    .filter((p) => tokens.every((t) => p.search_text.includes(t)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return { items: all.slice(from, from + ADMIN_PAGE_SIZE), total: all.length, page, pageSize: ADMIN_PAGE_SIZE };
}

export async function adminGetProduct(id: string): Promise<Product | null> {
  if (live()) {
    const { data, error } = await db().from("products").select("*").eq("id", id).maybeSingle();
    fail(error);
    return data ? normalizeProduct(data) : null;
  }
  return mockProducts.find((p) => p.id === id) ?? null;
}

function mockUnique(slug: string, sku: string | null | undefined, exceptId?: string) {
  if (mockProducts.some((p) => p.id !== exceptId && (p.slug === slug || (sku && p.sku === sku)))) {
    throw new AdminError(409, "duplicate: slug or SKU already exists");
  }
}

function withSearch<T extends Partial<Product>>(p: T): T {
  return { ...p, search_text: buildSearchText([p.name_ar, p.name_en, p.subtitle_ar, p.subtitle_en, p.sku]) };
}

export async function adminCreateProduct(input: ProductInput): Promise<Product> {
  if (live()) {
    const { data, error } = await db().from("products").insert(input).select("*").single();
    fail(error);
    return normalizeProduct(data);
  }
  mockUnique(input.slug, input.sku);
  const now = new Date().toISOString();
  const product = withSearch({ ...input, id: `p${Date.now()}`, created_at: now, updated_at: now, search_text: "" }) as Product;
  mockProducts.unshift(product);
  return product;
}

export async function adminUpdateProduct(id: string, patch: Partial<ProductInput>): Promise<Product> {
  if (live()) {
    const { data, error } = await db().from("products").update(patch).eq("id", id).select("*").single();
    fail(error);
    return normalizeProduct(data);
  }
  const i = mockProducts.findIndex((p) => p.id === id);
  if (i < 0) throw new AdminError(404, "not_found");
  if (patch.slug || patch.sku) mockUnique(patch.slug ?? mockProducts[i].slug, patch.sku ?? null, id);
  mockProducts[i] = withSearch({ ...mockProducts[i], ...patch, updated_at: new Date().toISOString() }) as Product;
  return mockProducts[i];
}

export async function adminDeleteProduct(id: string): Promise<Product | null> {
  const existing = await adminGetProduct(id);
  if (live()) {
    const { error } = await db().from("products").delete().eq("id", id);
    fail(error);
  } else {
    const i = mockProducts.findIndex((p) => p.id === id);
    if (i >= 0) mockProducts.splice(i, 1);
  }
  return existing;
}

export async function adminDuplicateProduct(id: string): Promise<Product> {
  const src = await adminGetProduct(id);
  if (!src) throw new AdminError(404, "not_found");
  const suffix = Date.now().toString(36).slice(-4);
  const input: ProductInput = {
    category_id: src.category_id,
    sku: null,
    name_ar: `${src.name_ar} (نسخة)`,
    name_en: src.name_en ? `${src.name_en} (Copy)` : null,
    slug: `${src.slug}-copy-${suffix}`.slice(0, 120),
    subtitle_ar: src.subtitle_ar ?? null,
    subtitle_en: src.subtitle_en ?? null,
    description_ar: src.description_ar ?? null,
    description_en: src.description_en ?? null,
    base_price_usd: src.base_price_usd,
    compare_at_price_usd: src.compare_at_price_usd ?? null,
    images: src.images,
    colors: src.colors.map((c) => ({ ...c, name_en: c.name_en ?? null })),
    variants: src.variants.map((v) => ({ ...v, label_en: v.label_en ?? null, detail_ar: v.detail_ar ?? null, detail_en: v.detail_en ?? null })),
    specs: src.specs.map((s) => ({ ...s, label_en: s.label_en ?? null, value_en: s.value_en ?? null })),
    in_stock: src.in_stock,
    is_featured: false,
    is_active: false, // drafts stay hidden until reviewed
    sort_order: src.sort_order,
  };
  return adminCreateProduct(input);
}

/* ------------------------------ Categories ------------------------------- */

export async function adminListCategories(): Promise<Category[]> {
  if (live()) {
    const { data, error } = await db().from("categories").select("*").order("sort_order");
    fail(error);
    return data ?? [];
  }
  return [...mockCategories].sort((a, b) => a.sort_order - b.sort_order);
}

export async function adminSaveCategory(id: string | null, input: CategoryInput): Promise<Category> {
  if (live()) {
    const q = id ? db().from("categories").update(input).eq("id", id) : db().from("categories").insert(input);
    const { data, error } = await q.select("*").single();
    fail(error);
    return data;
  }
  if (mockCategories.some((c) => c.slug === input.slug && c.id !== id)) throw new AdminError(409, "duplicate: slug already exists");
  if (id) {
    const i = mockCategories.findIndex((c) => c.id === id);
    if (i < 0) throw new AdminError(404, "not_found");
    mockCategories[i] = { ...mockCategories[i], ...input };
    return mockCategories[i];
  }
  const cat: Category = { ...input, id: `c${Date.now()}`, created_at: new Date().toISOString() };
  mockCategories.push(cat);
  return cat;
}

export async function adminDeleteCategory(id: string): Promise<void> {
  if (live()) {
    const { error } = await db().from("categories").delete().eq("id", id);
    fail(error);
    return;
  }
  const i = mockCategories.findIndex((c) => c.id === id);
  if (i >= 0) mockCategories.splice(i, 1);
}

/* ------------------------------- Settings -------------------------------- */

export async function adminGetSettings(): Promise<StoreSettings> {
  if (live()) {
    const { data, error } = await db().from("store_settings").select("*").eq("id", 1).single();
    fail(error);
    return { ...data, usd_to_syp_rate: Number(data.usd_to_syp_rate) };
  }
  return mockSettings;
}

export async function adminUpdateSettings(input: SettingsInput): Promise<StoreSettings> {
  if (live()) {
    const { data, error } = await db().from("store_settings").update(input).eq("id", 1).select("*").single();
    fail(error);
    return { ...data, usd_to_syp_rate: Number(data.usd_to_syp_rate) };
  }
  Object.assign(mockSettings, input, { updated_at: new Date().toISOString() });
  return mockSettings;
}

/* -------------------------------- Orders --------------------------------- */

export interface OrderListQuery {
  q?: string;
  status?: OrderStatus | null;
  page?: number;
}

export async function adminListOrders(query: OrderListQuery): Promise<{ items: Order[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, query.page ?? 1);
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  const q = (query.q ?? "").trim();
  if (live()) {
    let req = db().from("orders").select("*", { count: "exact" });
    if (query.status) req = req.eq("status", query.status);
    if (q) {
      const safe = q.replace(/[%,()]/g, "");
      req = /^cry-?\d+$/i.test(safe) || /^\d+$/.test(safe)
        ? req.ilike("invoice_code", `%${safe.replace(/^cry-?/i, "")}%`)
        : req.ilike("customer_name", `%${safe}%`);
    }
    const { data, count, error } = await req.order("created_at", { ascending: false }).range(from, from + ADMIN_PAGE_SIZE - 1);
    fail(error);
    const items = (data ?? []).map((o) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { edit_token, ...rest } = o;
      return { ...rest, total_usd: Number(o.total_usd), total_syp: Number(o.total_syp), exchange_rate_snapshot: Number(o.exchange_rate_snapshot) } as Order;
    });
    return { items, total: count ?? 0, page, pageSize: ADMIN_PAGE_SIZE };
  }
  const all = memOrders()
    .filter((o) => !query.status || o.status === query.status)
    .filter((o) => !q || o.invoice_code.toLowerCase().includes(q.toLowerCase()) || o.customer_name.includes(q));
  return { items: all.slice(from, from + ADMIN_PAGE_SIZE), total: all.length, page, pageSize: ADMIN_PAGE_SIZE };
}

export async function adminSetOrderStatus(id: string, status: OrderStatus): Promise<void> {
  if (live()) {
    const { error } = await db().from("orders").update({ status }).eq("id", id);
    fail(error);
    return;
  }
  const o = memOrders().find((x) => x.id === id);
  if (o) memSetStatus(o.invoice_code, status);
}

export async function adminCleanupStaleOrders(days: number): Promise<number> {
  const cutoff = new Date(Date.now() - Math.max(1, days) * 86_400_000).toISOString();
  if (live()) {
    const { data, error } = await db()
      .from("orders")
      .update({ status: "cancelled" })
      .eq("status", "pending")
      .lt("created_at", cutoff)
      .select("id");
    fail(error);
    return data?.length ?? 0;
  }
  const stale = memOrders().filter((o) => o.status === "pending" && o.created_at < cutoff);
  stale.forEach((o) => memSetStatus(o.invoice_code, "cancelled"));
  return stale.length;
}

/* ------------------------------- Dashboard ------------------------------- */

export interface AdminStats {
  products: number;
  outOfStock: number;
  untranslated: number;
  pendingOrders: number;
  stalePending: number;
  ordersToday: number;
  revenue30dUsd: number;
}

export async function adminStats(staleDays = 7): Promise<AdminStats> {
  const stale = new Date(Date.now() - staleDays * 86_400_000).toISOString();
  const today = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
  const d30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  if (live()) {
    const c = (q: PromiseLike<{ count: number | null }>) => Promise.resolve(q).then((r) => r.count ?? 0);
    const head = { count: "exact" as const, head: true };
    const [products, outOfStock, untranslated, pendingOrders, stalePending, ordersToday, revenue] = await Promise.all([
      c(db().from("products").select("id", head)),
      c(db().from("products").select("id", head).eq("in_stock", false)),
      c(db().from("products").select("id", head).or("name_en.is.null,name_en.eq.")),
      c(db().from("orders").select("id", head).eq("status", "pending")),
      c(db().from("orders").select("id", head).eq("status", "pending").lt("created_at", stale)),
      c(db().from("orders").select("id", head).gte("created_at", today)),
      db().from("orders").select("total_usd").gte("created_at", d30).neq("status", "cancelled").limit(5000),
    ]);
    const revenue30dUsd = (revenue.data ?? []).reduce((s, r) => s + Number(r.total_usd), 0);
    return { products, outOfStock, untranslated, pendingOrders, stalePending, ordersToday, revenue30dUsd };
  }
  const orders = memOrders();
  return {
    products: mockProducts.length,
    outOfStock: mockProducts.filter((p) => !p.in_stock).length,
    untranslated: mockProducts.filter((p) => !p.name_en).length,
    pendingOrders: orders.filter((o) => o.status === "pending").length,
    stalePending: orders.filter((o) => o.status === "pending" && o.created_at < stale).length,
    ordersToday: orders.filter((o) => o.created_at >= today).length,
    revenue30dUsd: orders.filter((o) => o.created_at >= d30 && o.status !== "cancelled").reduce((s, o) => s + o.total_usd, 0),
  };
}
