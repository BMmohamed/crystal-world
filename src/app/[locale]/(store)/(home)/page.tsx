import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDictionary, isLocale, pickLocale } from "@/i18n";
import { getCategories, getProducts, getStoreSettings, initialWindow, parseCatalogQuery } from "@/lib/catalog";
import { Header } from "@/components/store/Header";
import { SearchBar } from "@/components/store/SearchBar";
import { CategoryStrip } from "@/components/store/CategoryStrip";
import { CatalogToolbar } from "@/components/store/CatalogToolbar";
import { Footer } from "@/components/store/Footer";
import { Hero, PackagingFeature, TrustStrip, WhatsAppInquiry } from "@/components/store/HomeSections";
import { ProductGrid } from "@/components/product/ProductGrid";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  const [{ locale: raw }, sp] = await Promise.all([params, searchParams]);
  const locale = isLocale(raw) ? raw : "ar";
  const t = getDictionary(locale);
  const query = parseCatalogQuery(sp);

  const [settings, categories, firstWindow] = await Promise.all([
    getStoreSettings(),
    getCategories(),
    getProducts(query, initialWindow(query.page)),
  ]);

  const activeCategory = query.cat ? categories.find((c) => c.slug === query.cat) : null;
  const filtered = Boolean(query.q || query.cat || query.inStock);
  const title = query.q
    ? t.catalog.searchResults
    : activeCategory
      ? pickLocale(activeCategory.name_ar, activeCategory.name_en, locale)
      : t.catalog.newArrivals;

  // Everything except `page`: identifies the filter set the grid was rendered for.
  const filterKey = new URLSearchParams(
    Object.entries({ cat: query.cat, q: query.q, sort: query.sort === "newest" ? "" : query.sort, inStock: query.inStock ? "1" : "" }).filter(
      (entry): entry is [string, string] => Boolean(entry[1]),
    ),
  ).toString();

  return (
    <>
      <Header settings={settings} categories={categories} />
      <main className="mx-auto max-w-7xl space-y-8 px-4 pt-4 pb-14 sm:space-y-10 sm:px-6">
        <SearchBar />
        <Hero settings={settings} locale={locale} />
        <CategoryStrip categories={categories} allImage="/mock/showroom.webp" />

        <section id="catalog" className="scroll-mt-20 space-y-4" aria-labelledby="catalog-title">
          <div className="flex items-end justify-between gap-4">
            <h2 id="catalog-title" className="text-2xl font-extrabold sm:text-[28px]">
              {title}
            </h2>
            {filtered && (
              <Link
                href="/#catalog"
                scroll={false}
                className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-gold hover:text-gold-hover"
              >
                {t.catalog.viewAll}
                <ArrowRight className="size-3.5 rtl:rotate-180" />
              </Link>
            )}
          </div>
          <CatalogToolbar total={firstWindow.total} />
          <ProductGrid key={filterKey} initial={firstWindow} queryString={filterKey} />
        </section>

        <PackagingFeature locale={locale} />
        <TrustStrip locale={locale} />
        <WhatsAppInquiry settings={settings} locale={locale} />
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
