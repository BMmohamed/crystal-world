"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import type { ProductCardData } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { Price } from "@/components/ui/Price";
import { cn } from "@/lib/utils";
import { useWishlist } from "@/components/store/WishlistContext";
import { useToast } from "@/components/ui/Toast";
import { useQuickAdd } from "./QuickAdd";

export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const { t, pick } = useI18n();
  const wishlist = useWishlist();
  const quickAdd = useQuickAdd();
  const toast = useToast();
  const saved = wishlist.hydrated && wishlist.has(product.id);
  const name = pick(product.name_ar, product.name_en);
  const subtitle = pick(product.subtitle_ar, product.subtitle_en);
  const href = `/product/${product.slug}`;
  const hasCompare = product.compare_at_price_usd != null && product.compare_at_price_usd > product.base_price_usd;

  return (
    <article className="group relative flex flex-col rounded-2xl border border-line bg-surface p-2 shadow-card transition-shadow hover:shadow-md sm:p-2.5">
      <div className="relative">
        <Link href={href} tabIndex={-1} aria-hidden className="relative block aspect-square overflow-hidden rounded-xl bg-soft">
          {product.image && (
            <Image
              src={product.image}
              alt={name}
              fill
              priority={priority}
              sizes="(min-width: 1280px) 290px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              className={cn(
                "object-cover transition-transform duration-500 group-hover:scale-[1.03]",
                !product.in_stock && "opacity-60 grayscale-[35%]",
              )}
            />
          )}
        </Link>

        {!product.in_stock && (
          <span className="absolute top-2 start-2 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-bold text-muted backdrop-blur">
            {t.product.outOfStock}
          </span>
        )}

        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? t.product.removeFromWishlist : t.product.addToWishlist}
          onClick={() => toast(wishlist.toggle(product) ? t.wishlist.added : t.wishlist.removed)}
          className="absolute top-1.5 end-1.5 grid size-9 place-items-center rounded-full text-ink transition-transform active:scale-90"
        >
          <Heart
            className={cn("size-[21px] drop-shadow-[0_1px_1px_rgb(255_255_255/0.6)]", saved && "fill-gold text-gold")}
            strokeWidth={1.7}
          />
        </button>
        <button
          type="button"
          aria-label={`${t.product.quickAdd}: ${name}`}
          disabled={!product.in_stock}
          onClick={() => quickAdd(product)}
          className="absolute bottom-2 end-2 grid size-9 place-items-center rounded-full bg-ink text-white shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:bg-ink/40 disabled:shadow-none"
        >
          <Plus className="size-[18px]" strokeWidth={2.2} />
        </button>
      </div>

      <Link href={href} className="flex flex-1 flex-col px-1 pt-3 pb-1.5">
        <h3 className="line-clamp-1 text-[15px] font-bold leading-snug sm:text-base">{name}</h3>
        {subtitle && <p className="mt-0.5 line-clamp-1 text-[13px] text-muted">{subtitle}</p>}
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2.5">
          <Price usd={product.base_price_usd} className="text-lg font-extrabold leading-none" />
          {hasCompare && (
            <Price usd={product.compare_at_price_usd!} className="text-xs font-medium text-muted line-through" />
          )}
        </div>
      </Link>
    </article>
  );
}
