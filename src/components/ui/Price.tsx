"use client";

import { useI18n } from "@/i18n/LocaleProvider";
import { useCurrency } from "@/components/store/CurrencyProvider";
import { formatSyp, formatUsd, usdToSyp } from "@/lib/currency";
import { cn } from "@/lib/utils";

/**
 * Renders both currencies; the `usd:` / `syp:` variants (driven by
 * `<html data-currency>`) show the active one with no hydration flash.
 */
export function Price({ usd, className }: { usd: number; className?: string }) {
  const { locale } = useI18n();
  const { rate } = useCurrency();
  return (
    <span className={cn("tabular-nums", className)}>
      <bdi className="syp:hidden">{formatUsd(usd)}</bdi>
      <bdi className="hidden syp:inline">{formatSyp(usdToSyp(usd, rate), locale)}</bdi>
    </span>
  );
}
