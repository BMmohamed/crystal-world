"use client";

import type { ProductColor, ProductVariant } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

export function ColorPills({
  colors,
  value,
  onChange,
}: {
  colors: ProductColor[];
  value: ProductColor | null;
  onChange: (c: ProductColor) => void;
}) {
  const { t, pick } = useI18n();
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="font-bold">{t.productPage.color}</span>
        <span className="text-sm text-muted">{value ? pick(value.name_ar, value.name_en) : t.productPage.choose}</span>
      </div>
      <div role="radiogroup" aria-label={t.productPage.color} className="flex flex-wrap gap-2">
        {colors.map((c) => {
          const active = value?.name_ar === c.name_ar;
          return (
            <button
              key={c.name_ar}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={!c.in_stock}
              onClick={() => onChange(c)}
              className={cn(
                "flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
                active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink/30",
                !c.in_stock && "cursor-not-allowed opacity-40 line-through",
              )}
            >
              <span className="size-4 rounded-full ring-1 ring-black/10" style={{ backgroundColor: c.hex }} />
              {pick(c.name_ar, c.name_en)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function VariantPills({
  variants,
  value,
  onChange,
}: {
  variants: ProductVariant[];
  value: ProductVariant | null;
  onChange: (v: ProductVariant) => void;
}) {
  const { t, pick } = useI18n();
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="font-bold">{t.productPage.size}</span>
        <span className="text-sm font-semibold text-gold">
          {value ? pick(value.detail_ar, value.detail_en) : t.productPage.choose}
        </span>
      </div>
      <div role="radiogroup" aria-label={t.productPage.size} className="grid grid-cols-2 gap-2.5">
        {variants.map((v) => {
          const active = value?.label_ar === v.label_ar;
          return (
            <button
              key={v.label_ar}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={!v.in_stock}
              onClick={() => onChange(v)}
              className={cn(
                "h-12 rounded-full border px-3 text-sm font-bold transition-colors",
                active ? "border-ink bg-ink text-white" : "border-line bg-soft text-ink hover:border-ink/30",
                !v.in_stock && "cursor-not-allowed opacity-40 line-through",
              )}
            >
              {pick(v.label_ar, v.label_en)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function firstAvailable<T extends { in_stock: boolean }>(list: T[]): T | null {
  return list.find((x) => x.in_stock) ?? null;
}

export function QtyStepper({
  value,
  onChange,
  size = "md",
  labels,
}: {
  value: number;
  onChange: (n: number) => void;
  size?: "sm" | "md";
  labels: { increase: string; decrease: string };
}) {
  const btn = size === "sm" ? "size-7 text-base" : "size-10 text-lg";
  return (
    <div className={cn("flex items-center rounded-full border border-line bg-surface", size === "sm" ? "gap-1 p-1" : "gap-2 p-1.5")}>
      <button
        type="button"
        aria-label={labels.decrease}
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        className={cn("grid place-items-center rounded-full bg-soft font-bold text-ink disabled:opacity-40", btn)}
      >
        −
      </button>
      <span className={cn("text-center font-bold tabular-nums", size === "sm" ? "w-5 text-sm" : "w-7")}>{value}</span>
      <button
        type="button"
        aria-label={labels.increase}
        onClick={() => onChange(value + 1)}
        disabled={value >= 99}
        className={cn("grid place-items-center rounded-full bg-soft font-bold text-ink disabled:opacity-40", btn)}
      >
        +
      </button>
    </div>
  );
}
