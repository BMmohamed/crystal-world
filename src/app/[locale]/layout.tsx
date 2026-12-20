import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Cairo, Plus_Jakarta_Sans } from "next/font/google";
import { LOCALES, dirOf, getDictionary, isLocale } from "@/i18n";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { CurrencyProvider } from "@/components/store/CurrencyProvider";
import { currencyBootScript } from "@/lib/currency-boot";
import { ToastProvider } from "@/components/ui/Toast";
import { getStoreSettings } from "@/lib/catalog";
import { SiteAnalytics } from "@/components/store/SiteAnalytics";
import "../globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = getDictionary(isLocale(locale) ? locale : "ar");
  return { title: t.meta.title, description: t.meta.description };
}

export const viewport: Viewport = {
  themeColor: "#181614",
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Params;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const settings = await getStoreSettings();

  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      data-currency={settings.default_currency}
      className={`${cairo.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: currencyBootScript(settings.default_currency) }} />
      </head>
      <body className="min-h-dvh antialiased">
        <LocaleProvider locale={locale}>
          <CurrencyProvider rate={settings.usd_to_syp_rate} defaultCurrency={settings.default_currency}>
            <ToastProvider>{children}</ToastProvider>
          </CurrencyProvider>
        </LocaleProvider>
        <SiteAnalytics />
      </body>
    </html>
  );
}
