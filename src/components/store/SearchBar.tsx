"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Search, X } from "lucide-react";
import { useI18n } from "@/i18n/LocaleProvider";
import { useCatalogParams } from "@/hooks/useCatalogParams";

const DEBOUNCE_MS = 300;

export function SearchBar() {
  const { t } = useI18n();
  const { searchParams, update, isPending } = useCatalogParams();
  const urlQuery = searchParams.get("q") ?? "";
  const [value, setValue] = useState(urlQuery);
  const lastPushed = useRef(urlQuery);

  // Follow external URL changes (e.g. "clear filters", back button).
  useEffect(() => {
    if (urlQuery !== lastPushed.current) {
      lastPushed.current = urlQuery;
      setValue(urlQuery);
    }
  }, [urlQuery]);

  useEffect(() => {
    const trimmed = value.trim();
    if (trimmed === lastPushed.current) return;
    const id = window.setTimeout(() => {
      lastPushed.current = trimmed;
      update({ q: trimmed || null });
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [value, update]);

  return (
    <form role="search" className="relative" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="store-search" className="sr-only">
        {t.search.label}
      </label>
      <span className="pointer-events-none absolute inset-y-0 start-4 grid place-items-center text-muted">
        {isPending ? <LoaderCircle className="size-5 animate-spin" /> : <Search className="size-5" strokeWidth={1.8} />}
      </span>
      <input
        id="store-search"
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t.search.placeholder}
        className="h-12 w-full rounded-2xl border border-line bg-surface ps-12 pe-11 text-[15px] text-ink shadow-card outline-none transition-colors placeholder:text-muted/80 focus:border-gold [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label={t.search.clear}
          className="absolute inset-y-0 end-2 my-auto grid size-8 place-items-center rounded-full text-muted hover:bg-soft hover:text-ink"
        >
          <X className="size-4" />
        </button>
      )}
    </form>
  );
}
