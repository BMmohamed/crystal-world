import type { Product, ProductCardData } from "@/types/store";

export function toCardData(p: Product): ProductCardData {
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name_ar: p.name_ar,
    name_en: p.name_en,
    subtitle_ar: p.subtitle_ar,
    subtitle_en: p.subtitle_en,
    base_price_usd: p.base_price_usd,
    compare_at_price_usd: p.compare_at_price_usd,
    colors: p.colors,
    variants: p.variants,
    in_stock: p.in_stock,
    image: p.images[0] ?? null,
  };
}

export const toCardDataClient = toCardData;
