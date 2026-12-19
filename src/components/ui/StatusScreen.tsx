"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/LocaleProvider";

export function StatusScreen({
  code,
  title,
  body,
  action,
}: {
  code: string;
  title: { ar: string; en: string };
  body: { ar: string; en: string };
  action?: { label: { ar: string; en: string }; onClick: () => void };
}) {
  const { locale } = useI18n();
  const t = (v: { ar: string; en: string }) => (locale === "en" ? v.en : v.ar);
  return (
    <main className="grid min-h-dvh place-items-center bg-ivory px-4">
      <div className="w-full max-w-md rounded-3xl border border-line border-t-2 border-t-gold bg-surface p-8 text-center">
        <p className="text-5xl font-extrabold text-gold tabular-nums">{code}</p>
        <h1 className="mt-3 text-2xl font-extrabold">{t(title)}</h1>
        <p className="mt-2 text-muted">{t(body)}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {action && (
            <button type="button" onClick={action.onClick} className="h-11 rounded-full bg-gold px-6 font-bold text-ink hover:bg-gold-hover">
              {t(action.label)}
            </button>
          )}
          <Link href="/" className="inline-flex h-11 items-center rounded-full bg-ink px-6 font-bold text-white">
            {locale === "en" ? "Back to the store" : "العودة إلى المتجر"}
          </Link>
        </div>
      </div>
    </main>
  );
}
