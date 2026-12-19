import type { Metadata } from "next";
import { Suspense } from "react";
import { getDictionary, isLocale } from "@/i18n";
import { getCategories, getStoreSettings } from "@/lib/catalog";
import { Header } from "@/components/store/Header";
import { OrderView } from "@/components/order/OrderView";

type Params = Promise<{ locale: string; code: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, code } = await params;
  const t = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: `${t.order.pageTitle} ${decodeURIComponent(code)}`, robots: { index: false, follow: false } };
}

export default async function OrderPage({ params }: { params: Params }) {
  const { code } = await params;
  const [settings, categories] = await Promise.all([getStoreSettings(), getCategories()]);
  return (
    <>
      <Header settings={settings} categories={categories} />
      <Suspense>
        <OrderView code={decodeURIComponent(code).toUpperCase()} />
      </Suspense>
    </>
  );
}
