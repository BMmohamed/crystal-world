import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getStoreSettings } from "@/lib/catalog";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { isLocale } from "@/i18n";
import { POLICIES, POLICIES_UPDATED, POLICY_PAGES, isPolicyPage } from "@/content/policies";
import { cn } from "@/lib/utils";

type Params = Promise<{ locale: string; page: string }>;

export const dynamicParams = false;
export function generateStaticParams() {
  return POLICY_PAGES.map((page) => ({ page }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale: raw, page } = await params;
  const locale = isLocale(raw) ? raw : "ar";
  if (!isPolicyPage(page)) return {};
  const doc = POLICIES[page][locale];
  const settings = await getStoreSettings();
  const store = locale === "en" ? settings.store_name_en || settings.store_name_ar : settings.store_name_ar;
  return { title: `${doc.title} | ${store}`, description: doc.intro };
}

export default async function PolicyPage({ params }: { params: Params }) {
  const { locale: raw, page } = await params;
  const locale = isLocale(raw) ? raw : "ar";
  if (!isPolicyPage(page)) notFound();
  const doc = POLICIES[page][locale];
  const [settings, categories] = await Promise.all([getStoreSettings(), getCategories()]);

  return (
    <>
      <Header settings={settings} categories={categories} />
      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6">
        <nav aria-label={locale === "en" ? "Policies" : "السياسات"} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {POLICY_PAGES.map((p) => (
            <Link
              key={p}
              href={`/policies/${p}`}
              aria-current={p === page ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-bold",
                p === page ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:bg-soft",
              )}
            >
              {POLICIES[p][locale].title}
            </Link>
          ))}
        </nav>

        <header className="mt-6">
          <h1 className="text-3xl font-extrabold leading-tight">{doc.title}</h1>
          <p className="mt-2 text-sm text-muted">
            {locale === "en" ? "Last updated: " : "آخر تحديث: "}
            {POLICIES_UPDATED[locale]}
          </p>
          <p className="mt-4 leading-8 text-ink/90">{doc.intro}</p>
        </header>

        <div className="mt-6 space-y-4">
          {doc.sections.map((s) => (
            <section
              key={s.heading}
              className={cn("rounded-3xl border bg-surface p-5", s.highlight ? "border-2 border-gold" : "border-line")}
            >
              <h2 className="text-lg font-extrabold">{s.heading}</h2>
              {s.paragraphs?.map((p) => (
                <p key={p} className="mt-2 leading-8 text-ink/90">
                  {p}
                </p>
              ))}
              {s.bullets && (
                <ul className="mt-2 list-disc space-y-2 ps-5 leading-8 text-ink/90 marker:text-gold">
                  {s.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
