"use client";

import { ArrowUpDown, Check } from "lucide-react";
import type { ProductSort } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { useCatalogParams } from "@/hooks/useCatalogParams";
import { cn } from "@/lib/utils";

const SORTS: ProductSort[] = ["newest", "featured", "price_asc", "price_desc"];

export function CatalogToolbar({ total }: { total: number }) {
  const { t } = useI18n();
  const { searchParams, update, isPending } = useCatalogParams();
  const sort = (searchParams.get("sort") as ProductSort | null) ?? "newest";
  const inStock = searchParams.get("inStock") === "1";

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-3 gap-y-2 transition-opacity", isPending && "opacity-60")}>
      <p className="whitespace-nowrap text-sm text-muted tabular-nums" aria-live="polite">
        {t.catalog.resultsCount(total)}
      </p>
      <div className="ms-auto flex min-w-0 items-center gap-2">
        <button
          type="button"
          aria-pressed={inStock}
          onClick={() => update({ inStock: inStock ? null : "1" })}
          className={cn(
            "flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[13px] font-semibold transition-colors",
            inStock ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink/30",
          )}
        >
          {inStock && <Check className="size-3.5" strokeWidth={2.5} />}
          {t.catalog.inStockOnly}
        </button>
        <label className="relative flex h-9 min-w-0 items-center rounded-full border border-line bg-surface text-[13px] font-semibold hover:border-ink/30">
          <span className="sr-only">{t.catalog.sort}</span>
          <ArrowUpDown className="pointer-events-none absolute start-3 size-3.5 text-muted" />
          <select
            value={sort}
            onChange={(e) => update({ sort: e.target.value === "newest" ? null : e.target.value })}
            className="h-full max-w-40 min-w-0 cursor-pointer appearance-none truncate rounded-full bg-transparent ps-8 pe-3.5 outline-none"
          >
            {SORTS.map((s) => (
              <option key={s} value={s}>
                {t.catalog.sortOptions[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
