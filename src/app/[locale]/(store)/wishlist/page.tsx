import { getCategories, getStoreSettings } from "@/lib/catalog";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { WishlistView } from "@/components/store/WishlistView";
import { isLocale } from "@/i18n";

export default async function WishlistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : "ar";
  const [settings, categories] = await Promise.all([getStoreSettings(), getCategories()]);
  return (
    <>
      <Header settings={settings} categories={categories} />
      <WishlistView />
      <Footer settings={settings} locale={locale} />
    </>
  );
}
