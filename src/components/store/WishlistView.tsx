"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useI18n } from "@/i18n/LocaleProvider";
import { ProductCard } from "@/components/product/ProductCard";
import { useWishlist } from "./WishlistContext";

export function WishlistView() {
  const { t } = useI18n();
  const { items, hydrated } = useWishlist();
  return (
    <main className="mx-auto min-h-[60vh] max-w-7xl px-4 pt-6 pb-16 sm:px-6">
      <h1 className="mb-5 flex items-center gap-2 text-[28px] font-extrabold">
        <Heart className="size-6 fill-gold text-gold" />
        {t.wishlist.title}
        {hydrated && items.length > 0 && <span className="text-base font-semibold text-muted tabular-nums">({items.length})</span>}
      </h1>
      {!hydrated ? null : items.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-line bg-surface px-6 py-16 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-soft text-muted">
            <Heart className="size-7" />
          </span>
          <p className="mt-4 text-lg font-bold">{t.wishlist.empty}</p>
          <p className="mt-1 text-sm text-muted">{t.wishlist.emptyHint}</p>
          <Link href="/" className="mt-6 rounded-full bg-ink px-6 py-3 text-sm font-bold text-white">
            {t.wishlist.browse}
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {items.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
