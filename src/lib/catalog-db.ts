/** Supabase implementations of the catalog reads (see catalog.ts for the dispatcher). */
import type { CatalogPage, CatalogQuery, Category, Product, ProductCardData, StoreSettings } from "@/types/store";
import { supabasePublic } from "./supabase";
import { normalizeSearch } from "./search";

const CARD_COLUMNS =
  "id, slug, sku, name_ar, name_en, subtitle_ar, subtitle_en, base_price_usd, compare_at_price_usd, colors, variants, in_stock, images";

type CardRow = Omit<ProductCardData, "image"> & { images: string[] | null };

const toCard = ({ images, ...row }: CardRow): ProductCardData => ({
  ...row,
  base_price_usd: Number(row.base_price_usd),
  compare_at_price_usd: row.compare_at_price_usd == null ? null : Number(row.compare_at_price_usd),
  image: images?.[0] ?? null,
});

export async function dbGetStoreSettings(): Promise<StoreSettings | null> {
  const { data, error } = await supabasePublic().from("store_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw error;
  return data ? { ...data, usd_to_syp_rate: Number(data.usd_to_syp_rate) } : null;
}

export async function dbGetCategories(): Promise<Category[]> {
  const { data, error } = await supabasePublic()
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function dbGetProducts(
  query: CatalogQuery,
  window: { offset: number; limit: number },
  pageSize: number,
): Promise<CatalogPage<ProductCardData>> {
  const sb = supabasePublic();
  let req = sb.from("products").select(CARD_COLUMNS, { count: "exact" }).eq("is_active", true);

  if (query.cat) {
    const { data: cat } = await sb.from("categories").select("id").eq("slug", query.cat).maybeSingle();
    if (!cat) return { items: [], total: 0, shown: 0, page: 1, pageSize, hasMore: false };
    req = req.eq("category_id", cat.id);
  }
  if (query.inStock) req = req.eq("in_stock", true);
  // Each token must match; ILIKE on search_text is served by the pg_trgm GIN index.
  for (const token of normalizeSearch(query.q).split(" ").filter(Boolean).slice(0, 6)) {
    req = req.ilike("search_text", `%${token.replace(/[%_]/g, "")}%`);
  }
  switch (query.sort) {
    case "price_asc":
      req = req.order("base_price_usd", { ascending: true });
      break;
    case "price_desc":
      req = req.order("base_price_usd", { ascending: false });
      break;
    case "featured":
      req = req.order("is_featured", { ascending: false }).order("sort_order", { ascending: true });
      break;
    default:
      req = req.order("created_at", { ascending: false });
  }
  req = req.order("id").range(window.offset, window.offset + window.limit - 1);

  const { data, count, error } = await req;
  if (error) throw error;
  const items = ((data ?? []) as unknown as CardRow[]).map(toCard);
  const total = count ?? items.length;
  const shown = window.offset + items.length;
  return { items, total, shown, page: Math.max(1, Math.ceil(shown / pageSize)), pageSize, hasMore: shown < total };
}

export async function dbGetProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await supabasePublic().from("products").select("*").eq("slug", slug).eq("is_active", true).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    ...data,
    base_price_usd: Number(data.base_price_usd),
    compare_at_price_usd: data.compare_at_price_usd == null ? null : Number(data.compare_at_price_usd),
    images: data.images ?? [],
    colors: data.colors ?? [],
    variants: data.variants ?? [],
    specs: data.specs ?? [],
  };
}

export async function dbGetSitemapEntries(): Promise<Array<{ slug: string; updated_at: string }>> {
  const { data, error } = await supabasePublic().from("products").select("slug, updated_at").eq("is_active", true).limit(5000);
  if (error) throw error;
  return data ?? [];
}
