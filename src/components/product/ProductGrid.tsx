"use client";

import Link from "next/link";
import { useState } from "react";
import { LoaderCircle, SearchX } from "lucide-react";
import type { CatalogPage, ProductCardData } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { buildCatalogQuery } from "@/hooks/useCatalogParams";
import { ProductCard } from "./ProductCard";

/**
 * Receives the server-rendered first window; "Load More" fetches the next
 * 20 from /api/products and mirrors `?page=` into the URL without a reload.
 * The parent keys this component by the active filters, which resets it.
 */
export function ProductGrid({ initial, queryString }: { initial: CatalogPage<ProductCardData>; queryString: string }) {
  const { t } = useI18n();
  const [items, setItems] = useState(initial.items);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const total = initial.total;

  async function loadMore() {
    if (loading) return;
    setLoading(true);
    setError(false);
    const nextPage = page + 1;
    try {
      const params = new URLSearchParams(queryString);
      params.set("page", String(nextPage));
      const res = await fetch(`/api/products?${params}`);
      if (!res.ok) throw new Error(String(res.status));
      const data: CatalogPage<ProductCardData> = await res.json();
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...data.items.filter((p) => !seen.has(p.id))];
      });
      setPage(nextPage);
      setHasMore(data.hasMore);
      const url = `${window.location.pathname}${buildCatalogQuery(new URLSearchParams(window.location.search), { page: String(nextPage) })}`;
      window.history.replaceState(window.history.state, "", url);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-line bg-surface px-6 py-14 text-center">
        <span className="mb-4 grid size-14 place-items-center rounded-full bg-soft text-muted">
          <SearchX className="size-6" />
        </span>
        <p className="text-lg font-bold">{t.catalog.empty}</p>
        <p className="mt-1 text-sm text-muted">{t.catalog.emptyHint}</p>
        <Link href="/#catalog" scroll={false} className="mt-5 rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-white">
          {t.catalog.resetFilters}
        </Link>
      </div>
    );
  }

  const progress = Math.round((items.length / Math.max(total, 1)) * 100);

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
        {items.map((product, i) => (
          <li key={product.id}>
            <ProductCard product={product} priority={i < 4} />
          </li>
        ))}
      </ul>

      <div className="mx-auto mt-8 flex max-w-xs flex-col items-center gap-3 text-center">
        <p className="text-sm text-muted tabular-nums">{t.catalog.showing(items.length, total)}</p>
        <div className="h-1 w-full overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${progress}%` }} />
        </div>
        {hasMore && (
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full border border-ink bg-surface font-bold text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-70"
          >
            {loading && <LoaderCircle className="size-4 animate-spin" />}
            {loading ? t.common.loading : t.catalog.loadMore}
          </button>
        )}
        {error && (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {t.catalog.loadError}
          </p>
        )}
      </div>
    </div>
  );
}
