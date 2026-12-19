"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Currency } from "@/types/store";
import { CURRENCY_COOKIE } from "@/i18n/config";
import { isCurrency } from "@/lib/currency";
import { savePreference } from "@/lib/prefs";

interface CurrencyContextValue {
  currency: Currency;
  rate: number;
  setCurrency: (next: Currency) => void;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

/**
 * Prices render both currencies; CSS shows one based on `<html data-currency>`,
 * which an inline head script sets from the cookie before first paint.
 * That keeps statically rendered pages flash-free.
 */
export function CurrencyProvider({
  rate,
  defaultCurrency,
  children,
}: {
  rate: number;
  defaultCurrency: Currency;
  children: React.ReactNode;
}) {
  const [currency, setState] = useState<Currency>(defaultCurrency);

  useEffect(() => {
    const fromDom = document.documentElement.dataset.currency;
    if (isCurrency(fromDom)) setState(fromDom);
  }, []);

  const setCurrency = useCallback((next: Currency) => {
    document.documentElement.dataset.currency = next;
    savePreference(CURRENCY_COOKIE, next);
    setState(next);
  }, []);

  const value = useMemo(() => ({ currency, rate, setCurrency }), [currency, rate, setCurrency]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be used inside <CurrencyProvider>");
  return ctx;
}
