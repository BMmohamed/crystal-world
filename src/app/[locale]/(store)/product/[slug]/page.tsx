import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, pickLocale } from "@/i18n";
import { getProductBySlug, getStoreSettings } from "@/lib/catalog";
import { ProductHeader, ProductView } from "@/components/product/ProductView";

/** On-demand ISR: nothing is pre-generated; each slug renders on first visit, then is cached. */
export const dynamicParams = true;
export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = isLocale(raw) ? raw : "ar";
  const product = await getProductBySlug(slug);
  if (!product) return { title: getDictionary(locale).productPage.notFound };
  const settings = await getStoreSettings();
  const name = pickLocale(product.name_ar, product.name_en, locale);
  const store = pickLocale(settings.store_name_ar, settings.store_name_en, locale);
  const description = pickLocale(product.description_ar, product.description_en, locale) || name;
  return {
    title: `${name} | ${store}`,
    description,
    openGraph: { title: name, description, images: product.images.slice(0, 1), locale: locale === "ar" ? "ar_SY" : "en_US", type: "website" },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getStoreSettings()]);
  if (!product) notFound();
  return (
    <>
      <ProductHeader settings={settings} product={product} />
      <ProductView product={product} />
    </>
  );
}
