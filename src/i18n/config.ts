import type { Locale } from "@/types/store";

export const LOCALES = ["ar", "en"] as const satisfies readonly Locale[];
export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_COOKIE = "locale";
export const CURRENCY_COOKIE = "currency";
/** One year, in seconds. */
export const PREF_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return value === "ar" || value === "en";
}

export function dirOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

/**
 * Bilingual fallback: English mode shows the English value when it exists,
 * otherwise the Arabic one, so untranslated fields never render blank.
 */
export function pickLocale(
  ar: string | null | undefined,
  en: string | null | undefined,
  locale: Locale,
): string {
  if (locale === "en" && en && en.trim()) return en;
  return ar ?? en ?? "";
}
