"use client";

import { useCallback, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export type CatalogParamUpdates = Partial<Record<"cat" | "q" | "sort" | "inStock" | "page", string | null>>;

/** Builds a query string from the current URL plus updates. Any filter change resets `page`. */
export function buildCatalogQuery(current: URLSearchParams, updates: CatalogParamUpdates): string {
  const next = new URLSearchParams(current);
  const touchesFilters = Object.keys(updates).some((k) => k !== "page");
  if (touchesFilters) next.delete("page");
  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === undefined || value === "") next.delete(key);
    else next.set(key, value);
  }
  const qs = next.toString();
  return qs ? `?${qs}` : "";
}

export function useCatalogParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const hrefWith = useCallback(
    (updates: CatalogParamUpdates) => `${pathname}${buildCatalogQuery(searchParams, updates)}`,
    [pathname, searchParams],
  );

  const update = useCallback(
    (updates: CatalogParamUpdates) => {
      startTransition(() => router.replace(hrefWith(updates), { scroll: false }));
    },
    [router, hrefWith],
  );

  return { searchParams, hrefWith, update, isPending };
}
