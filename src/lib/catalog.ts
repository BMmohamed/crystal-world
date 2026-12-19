/**
 * Catalog data access. Uses Supabase when NEXT_PUBLIC_SUPABASE_URL / ANON_KEY are set,
 * otherwise the in-memory mock catalog. Supabase reads are cached with the
 * `catalog` tag; admin writes call revalidateTag("catalog").
 */
import type {
  CatalogPage,
  CatalogQuery,
  Category,
  Product,
  ProductCardData,
  ProductSort,
  StoreSettings,
} from "@/types/store";
import { mockCategories } from "@/data/mock/categories";
import { mockProducts } from "@/data/mock/products";
import { mockSettings } from "@/data/mock/settings";
import { normalizeSearch } from "./search";
import { toCardData } from "./card-data";
import { unstable_cache } from "next/cache";
import { assertDemoAllowed, isSupabaseConfigured } from "./supabase";
import { dbGetCategories, dbGetProductBySlug, dbGetProducts, dbGetSitemapEntries, dbGetStoreSettings } from "./catalog-db";

export const CATALOG_TAG = "catalog";
const cached = <A extends unknown[], R>(fn: (...a: A) => Promise<R>, key: string) =>
  unstable_cache(fn, [key], { tags: [CATALOG_TAG], revalidate: 3600 });

export { toCardData };

export const STORE_PAGE_SIZE = 20;
/** Initial render may cover several pages (?page=N after "Load More"); cap it. */
export const MAX_INITIAL_PAGES = 10;

const SORTS: readonly ProductSort[] = ["newest", "featured", "price_asc", "price_desc"];

type RawParams = Record<string, string | string[] | undefined> | URLSearchParams;

function readParam(params: RawParams, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

export function parseCatalogQuery(params: RawParams): CatalogQuery {
  const cat = readParam(params, "cat")?.trim();
  const sort = readParam(params, "sort") as ProductSort | undefined;
  const page = Number.parseInt(readParam(params, "page") ?? "1", 10);
  return {
    cat: cat && cat !== "all" ? cat.slice(0, 80) : null,
    q: (readParam(params, "q") ?? "").trim().slice(0, 80),
    sort: sort && SORTS.includes(sort) ? sort : "newest",
    inStock: readParam(params, "inStock") === "1",
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 1000) : 1,
  };
}

function compare(sort: ProductSort) {
  return (a: Product, b: Product): number => {
    switch (sort) {
      case "price_asc":
        return a.base_price_usd - b.base_price_usd;
      case "price_desc":
        return b.base_price_usd - a.base_price_usd;
      case "featured":
        return Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order;
      case "newest":
      default:
        return b.created_at.localeCompare(a.created_at);
    }
  };
}

async function mockGetStoreSettings(): Promise<StoreSettings> {
  return mockSettings;
}

async function mockGetCategories(): Promise<Category[]> {
  return mockCategories.filter((c) => c.is_active).sort((a, b) => a.sort_order - b.sort_order);
}

/**
 * Returns one window of the filtered catalog: `limit` items starting at `offset`.
 * Only this window is ever sent to the client.
 */
async function mockGetProducts(
  query: CatalogQuery,
  window: { offset: number; limit: number },
): Promise<CatalogPage<ProductCardData>> {
  const category = query.cat ? mockCategories.find((c) => c.slug === query.cat) : null;
  const tokens = query.q ? normalizeSearch(query.q).split(" ").filter(Boolean) : [];

  const filtered = mockProducts
    .filter((p) => p.is_active)
    .filter((p) => !query.cat || (category ? p.category_id === category.id : false))
    .filter((p) => !query.inStock || p.in_stock)
    .filter((p) => tokens.every((t) => p.search_text.includes(t)))
    .sort(compare(query.sort));

  const items = filtered.slice(window.offset, window.offset + window.limit).map(toCardData);
  const shown = window.offset + items.length;
  return {
    items,
    total: filtered.length,
    shown,
    page: Math.max(1, Math.ceil(shown / STORE_PAGE_SIZE)),
    pageSize: STORE_PAGE_SIZE,
    hasMore: shown < filtered.length,
  };
}

export function pageWindow(page: number): { offset: number; limit: number } {
  return { offset: (page - 1) * STORE_PAGE_SIZE, limit: STORE_PAGE_SIZE };
}

/** First render covers pages 1..N so a reload after "Load More" keeps its place. */
export function initialWindow(page: number): { offset: number; limit: number } {
  return { offset: 0, limit: Math.min(page, MAX_INITIAL_PAGES) * STORE_PAGE_SIZE };
}

async function mockGetProductBySlug(slug: string): Promise<Product | null> {
  return mockProducts.find((p) => p.slug === slug && p.is_active) ?? null;
}

/* ---------------- Public API (dispatch: Supabase or mock) ---------------- */

const dbSettings = cached(dbGetStoreSettings, "settings");
const dbCategories = cached(dbGetCategories, "categories");
const dbProducts = cached(
  (query: CatalogQuery, window: { offset: number; limit: number }) => dbGetProducts(query, window, STORE_PAGE_SIZE),
  "products",
);
const dbProduct = cached(dbGetProductBySlug, "product");

/** Demo catalog only off Vercel (see assertDemoAllowed). */
function demo<T>(fn: () => T): T {
  assertDemoAllowed();
  return fn();
}

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) return demo(mockGetStoreSettings);
  // No mock fallback here: a wrong WhatsApp number or exchange rate is worse than an error page.
  const settings = await dbSettings();
  if (!settings) throw new Error("store_settings row id=1 is missing — run supabase/migrations/001_initial_schema.sql");
  return settings;
}

export async function getCategories(): Promise<Category[]> {
  return isSupabaseConfigured() ? dbCategories() : demo(mockGetCategories);
}

export async function getProducts(
  query: CatalogQuery,
  window: { offset: number; limit: number },
): Promise<CatalogPage<ProductCardData>> {
  return isSupabaseConfigured() ? dbProducts(query, window) : demo(() => mockGetProducts(query, window));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  return isSupabaseConfigured() ? dbProduct(slug) : demo(() => mockGetProductBySlug(slug));
}

export async function getSitemapEntries(): Promise<Array<{ slug: string; updated_at: string }>> {
  if (isSupabaseConfigured()) return dbGetSitemapEntries();
  return demo(() => mockProducts.filter((p) => p.is_active).map((p) => ({ slug: p.slug, updated_at: p.updated_at })));
}
