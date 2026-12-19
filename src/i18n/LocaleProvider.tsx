"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/types/store";
import { readCookie, readStored, savePreference } from "@/lib/prefs";
import { LOCALE_COOKIE, dirOf, isLocale, pickLocale } from "./config";
import { getDictionary, type Dictionary } from "./index";

interface LocaleContextValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: Dictionary;
  /** `pick(field_ar, field_en)` with the English → Arabic fallback rule. */
  pick: (ar: string | null | undefined, en: string | null | undefined) => string;
  setLocale: (next: Locale) => void;
  isSwitching: boolean;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const router = useRouter();
  const [isSwitching, startTransition] = useTransition();

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return;
      savePreference(LOCALE_COOKIE, next);
      const root = document.documentElement;
      root.lang = next;
      root.dir = dirOf(next);
      // The middleware reads the cookie and serves the matching locale tree.
      startTransition(() => router.refresh());
    },
    [locale, router],
  );

  // A visitor whose cookie was cleared but who chose a language before
  // (kept in localStorage) gets their language back.
  useEffect(() => {
    const stored = readStored(LOCALE_COOKIE);
    if (!readCookie(LOCALE_COOKIE) && isLocale(stored) && stored !== locale) setLocale(stored);
    else if (readStored(LOCALE_COOKIE) !== locale) savePreference(LOCALE_COOKIE, locale);
  }, [locale, setLocale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      dir: dirOf(locale),
      t: getDictionary(locale),
      pick: (ar, en) => pickLocale(ar, en, locale),
      setLocale,
      isSwitching,
    }),
    [locale, setLocale, isSwitching],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useI18n(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useI18n must be used inside <LocaleProvider>");
  return ctx;
}
