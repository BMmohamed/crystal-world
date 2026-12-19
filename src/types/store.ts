export type Locale = "ar" | "en";
export type Currency = "USD" | "SYP";

export interface Category {
  id: string;
  name_ar: string;
  name_en?: string | null;
  slug: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface ProductColor {
  name_ar: string;
  name_en?: string | null;
  hex: string;
  in_stock: boolean;
}

export interface ProductVariant {
  label_ar: string;
  label_en?: string | null;
  detail_ar?: string | null;
  detail_en?: string | null;
  price_usd: number;
  in_stock: boolean;
}

export interface ProductSpec {
  label_ar: string;
  label_en?: string | null;
  value_ar: string;
  value_en?: string | null;
}

export interface Product {
  id: string;
  category_id: string | null;
  sku: string | null;
  name_ar: string;
  name_en?: string | null;
  slug: string;
  subtitle_ar?: string | null;
  subtitle_en?: string | null;
  description_ar?: string | null;
  description_en?: string | null;
  base_price_usd: number;
  compare_at_price_usd?: number | null;
  images: string[];
  colors: ProductColor[];
  variants: ProductVariant[];
  specs: ProductSpec[];
  search_text: string;
  in_stock: boolean;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/** The slim shape sent to product cards and the paginated products API. */
export type ProductCardData = Pick<
  Product,
  | "id"
  | "slug"
  | "sku"
  | "name_ar"
  | "name_en"
  | "subtitle_ar"
  | "subtitle_en"
  | "base_price_usd"
  | "compare_at_price_usd"
  | "colors"
  | "variants"
  | "in_stock"
> & { image: string | null };

export interface StoreSettings {
  id: 1;
  store_name_ar: string;
  store_name_en?: string | null;
  announcement_ar: string;
  announcement_en?: string | null;
  hero_badge_ar: string;
  hero_badge_en?: string | null;
  hero_title_ar: string;
  hero_title_en?: string | null;
  logo_url: string | null;
  hero_image_url: string | null;
  whatsapp_number: string;
  usd_to_syp_rate: number;
  default_currency: Currency;
  instagram_url: string | null;
  facebook_url: string | null;
  updated_at: string;
}

export type ProductSort = "newest" | "featured" | "price_asc" | "price_desc";

export interface CatalogQuery {
  cat: string | null;
  q: string;
  sort: ProductSort;
  inStock: boolean;
  page: number;
}

export interface CatalogPage<T> {
  items: T[];
  total: number;
  /** Number of items covered so far (offset + items.length). */
  shown: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

/** Immutable, server-priced line snapshot stored in `orders.items`. */
export interface OrderItem {
  product_id: string;
  slug: string;
  sku: string | null;
  name_ar: string;
  name_en?: string | null;
  image: string | null;
  color_name_ar: string | null;
  color_name_en?: string | null;
  variant_label_ar: string | null;
  variant_label_en?: string | null;
  unit_price_usd: number;
  quantity: number;
  line_total_usd: number;
}

export interface Order {
  id: string;
  invoice_code: string;
  customer_name: string;
  governorate: string;
  address: string;
  notes: string | null;
  /** Public order views only: true once delivered/cancelled; address and notes are then blanked server-side. */
  address_masked?: boolean;
  /** Set only when the customer saves an edit (merchant status changes leave it alone). */
  customer_edited_at?: string | null;
  items: OrderItem[];
  display_currency: Currency;
  locale: Locale;
  exchange_rate_snapshot: number;
  total_usd: number;
  total_syp: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}
