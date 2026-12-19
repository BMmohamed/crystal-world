"use client";

import { useI18n } from "@/i18n/LocaleProvider";
import { useCurrency } from "./CurrencyProvider";
import { cn } from "@/lib/utils";

type Tone = "dark" | "light";

const toneClasses: Record<Tone, { idle: string; divider: string }> = {
  dark: { idle: "text-white/55 hover:text-white", divider: "text-white/25" },
  light: { idle: "text-muted hover:text-ink", divider: "text-line" },
};

/** `USD | ل.س` — the active state comes from <html data-currency> so SSR never flashes. */
export function CurrencySwitcher({ tone = "dark", className }: { tone?: Tone; className?: string }) {
  const { t } = useI18n();
  const { setCurrency } = useCurrency();
  const c = toneClasses[tone];
  const btn = "px-1 py-1 font-semibold tracking-wide transition-colors";
  return (
    <div role="group" aria-label={t.topBar.currency} className={cn("flex items-center", className)}>
      <button type="button" onClick={() => setCurrency("USD")} className={cn(btn, c.idle, "usd:font-bold usd:text-gold usd:hover:text-gold")}>
        USD
      </button>
      <span aria-hidden className={c.divider}>|</span>
      <button type="button" onClick={() => setCurrency("SYP")} className={cn(btn, c.idle, "syp:font-bold syp:text-gold syp:hover:text-gold")}>
        ل.س
      </button>
    </div>
  );
}

/** `AR | EN` */
export function LanguageSwitcher({ tone = "dark", className }: { tone?: Tone; className?: string }) {
  const { locale, setLocale, t, isSwitching } = useI18n();
  const c = toneClasses[tone];
  const btn = "px-1 py-1 font-semibold tracking-wide transition-colors disabled:cursor-default";
  return (
    <div
      role="group"
      aria-label={t.topBar.language}
      aria-busy={isSwitching}
      className={cn("flex items-center", isSwitching && "opacity-60", className)}
    >
      {(["ar", "en"] as const).map((code, i) => (
        <span key={code} className="flex items-center">
          {i > 0 && <span aria-hidden className={c.divider}>|</span>}
          <button
            type="button"
            lang={code}
            onClick={() => setLocale(code)}
            disabled={locale === code}
            aria-pressed={locale === code}
            className={cn(btn, locale === code ? "font-bold text-gold" : c.idle)}
          >
            {code.toUpperCase()}
          </button>
        </span>
      ))}
    </div>
  );
}
