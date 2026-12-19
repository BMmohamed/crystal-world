import type { Category } from "@/types/store";

const at = "2026-11-01T09:00:00.000Z";

const __g = globalThis as unknown as { __crystalMockCategories?: Category[] };
/** Shared across Next's route-handler and page bundles so demo-mode admin edits show up everywhere. */
export const mockCategories: Category[] = (__g.__crystalMockCategories ??= [
  { id: "c1", slug: "dinner-sets", name_ar: "أطقم سفرة", name_en: "Dinner Sets", image_url: "/mock/dinner.webp", sort_order: 1, is_active: true, created_at: at },
  { id: "c2", slug: "coffee-cups", name_ar: "فناجين قهوة", name_en: "Coffee Cups", image_url: "/mock/coffee.webp", sort_order: 2, is_active: true, created_at: at },
  { id: "c3", slug: "crystal-serveware", name_ar: "ضيافة كريستال", name_en: "Crystal Serveware", image_url: "/mock/crystal.webp", sort_order: 3, is_active: true, created_at: at },
  { id: "c4", slug: "decor", name_ar: "ديكور", name_en: "Decor", image_url: "/mock/candle.webp", sort_order: 4, is_active: true, created_at: at },
  { id: "c5", slug: "cookware", name_ar: "أواني الطبخ", name_en: "Cookware", image_url: "/mock/pots.webp", sort_order: 5, is_active: true, created_at: at },
  { id: "c6", slug: "cutlery-gifts", name_ar: "ملاعق وهدايا", name_en: "Cutlery & Gifts", image_url: "/mock/giftbox.webp", sort_order: 6, is_active: true, created_at: at },
  // No English name on purpose: exercises the English → Arabic fallback.
  { id: "c7", slug: "dining-furniture", name_ar: "أثاث السفرة", name_en: null, image_url: "/mock/chair.webp", sort_order: 7, is_active: true, created_at: at },
]);
