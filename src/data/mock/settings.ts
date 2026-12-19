import type { StoreSettings } from "@/types/store";

const __g = globalThis as unknown as { __crystalMockSettings?: StoreSettings };
/** Shared across Next's route-handler and page bundles so demo-mode admin edits show up everywhere. */
export const mockSettings: StoreSettings = (__g.__crystalMockSettings ??= {
  id: 1,
  store_name_ar: "عالم الكريستال",
  store_name_en: "Alam Al-Crystal",
  announcement_ar: "توصيل آمن لجميع المحافظات السورية",
  announcement_en: "Safe delivery across all Syrian governorates",
  hero_badge_ar: "تشكيلة الضيافة والكريستال",
  hero_badge_en: "Hospitality & Crystal Collection",
  hero_title_ar: "فخامة الكريستال\nتجمّل مائدتك",
  hero_title_en: "Crystal Luxury\nFor Your Table",
  logo_url: "/mock/logo.webp",
  hero_image_url: "/mock/hero.webp",
  // Placeholder: replace with the store's real WhatsApp number (international format, no "+").
  whatsapp_number: "963900000000",
  usd_to_syp_rate: 13000,
  default_currency: "USD",
  instagram_url: "https://instagram.com/",
  facebook_url: "https://facebook.com/",
  updated_at: "2026-12-19T10:00:00.000Z",
});
