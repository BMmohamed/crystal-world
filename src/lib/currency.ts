import type { Currency, Locale } from "@/types/store";

export const CURRENCIES = ["USD", "SYP"] as const satisfies readonly Currency[];

export function isCurrency(value: unknown): value is Currency {
  return value === "USD" || value === "SYP";
}

/**
 * SYP rounding step, adapted to the rate so low rates don't lose real money:
 * rate >= 5000 → nearest 1,000 · rate >= 500 → nearest 100 · otherwise nearest 10.
 * MUST stay identical to public.syp_round() in supabase/migrations/002_order_rpcs.sql.
 */
export function sypStep(rate: number): number {
  if (rate >= 5000) return 1000;
  if (rate >= 500) return 100;
  return 10;
}

/** USD → SYP using the store rate, rounded with the adaptive step above. */
export function usdToSyp(usd: number, rate: number): number {
  const step = sypStep(rate);
  // Trim float noise (e.g. 1.15 * 300 = 344.99999999999994) so halves round like Postgres numeric does.
  const exact = Number((usd * rate).toFixed(6));
  return Math.round(exact / step) * step;
}

const usdFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const sypFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatUsd(usd: number): string {
  return `$${usdFormat.format(usd)}`;
}

export function formatSyp(syp: number, locale: Locale): string {
  return `${sypFormat.format(syp)} ${locale === "ar" ? "ل.س" : "SYP"}`;
}

export function formatPrice(usd: number, currency: Currency, rate: number, locale: Locale): string {
  return currency === "USD" ? formatUsd(usd) : formatSyp(usdToSyp(usd, rate), locale);
}
