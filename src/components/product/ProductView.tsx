"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Archive, ArrowRight, Heart, ShoppingBag, Truck } from "lucide-react";
import type { Product, ProductColor, ProductVariant, StoreSettings } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { buildLine, useCart } from "@/components/cart/CartContext";
import { useWishlist } from "@/components/store/WishlistContext";
import { useToast } from "@/components/ui/Toast";
import { Logo } from "@/components/ui/Logo";
import { Price } from "@/components/ui/Price";
import { toCardDataClient } from "@/lib/card-data";
import { cn } from "@/lib/utils";
import { ColorPills, QtyStepper, VariantPills, firstAvailable } from "./OptionPickers";

export function ProductHeader({ settings, product }: { settings: StoreSettings; product: Product }) {
  const { t, pick } = useI18n();
  const router = useRouter();
  const wishlist = useWishlist();
  const toast = useToast();
  const saved = wishlist.hydrated && wishlist.has(product.id);
  const name = pick(settings.store_name_ar, settings.store_name_en);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/90 backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center px-3 sm:px-4">
        <button
          type="button"
          aria-label={t.productPage.back}
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
          className="grid size-11 place-items-center justify-self-start rounded-full border border-line bg-surface text-ink hover:bg-soft"
        >
          <ArrowRight className="size-5 ltr:rotate-180" strokeWidth={1.8} />
        </button>
        <Link href="/" className="flex min-w-0 items-center gap-2 justify-self-center min-[380px]:gap-2.5">
          <Logo src={settings.logo_url} alt={name} size={38} />
          <span className="min-w-0 truncate text-lg font-bold tracking-tight min-[380px]:text-xl sm:text-2xl">{name}</span>
        </Link>
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? t.product.removeFromWishlist : t.product.addToWishlist}
          onClick={() => toast(wishlist.toggle(toCardDataClient(product)) ? t.wishlist.added : t.wishlist.removed)}
          className="grid size-11 place-items-center justify-self-end text-ink transition-transform active:scale-90"
        >
          <Heart className={cn("size-6", saved && "fill-gold text-gold")} strokeWidth={1.7} />
        </button>
      </div>
    </header>
  );
}

export function ProductView({ product }: { product: Product }) {
  const { t, pick } = useI18n();
  const cart = useCart();
  const toast = useToast();
  const [imageIndex, setImageIndex] = useState(0);
  const [color, setColor] = useState<ProductColor | null>(firstAvailable(product.colors));
  const [variant, setVariant] = useState<ProductVariant | null>(firstAvailable(product.variants));
  const [qty, setQty] = useState(1);

  const name = pick(product.name_ar, product.name_en);
  const unit = variant?.price_usd ?? product.base_price_usd;
  const available =
    product.in_stock &&
    (product.colors.length === 0 || Boolean(color?.in_stock)) &&
    (product.variants.length === 0 || Boolean(variant?.in_stock));
  const subtitle = [pick(product.subtitle_ar, product.subtitle_en), variant && pick(variant.detail_ar, variant.detail_en)]
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join(" · ");
  const images = product.images.length ? product.images : [];

  function addToCart() {
    if (!available) return;
    cart.add(buildLine(toCardDataClient(product), color, variant, qty));
    toast(t.cart.added);
  }

  return (
    <>
      <main className="mx-auto max-w-7xl px-4 pt-4 pb-32 sm:px-6 md:grid md:grid-cols-2 md:gap-10 md:pt-8 lg:gap-14">
        {/* Gallery */}
        <div className="md:sticky md:top-24 md:self-start">
          <div className="rounded-3xl border border-line bg-surface p-2.5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-soft">
              {images[imageIndex] && (
                <Image
                  key={images[imageIndex]}
                  src={images[imageIndex]}
                  alt={name}
                  fill
                  priority
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              )}
            </div>
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImageIndex(i)}
                  aria-label={`${name} ${i + 1}`}
                  aria-current={i === imageIndex}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-2xl border-[3px] bg-soft transition-colors",
                    i === imageIndex ? "border-gold" : "border-transparent hover:border-line",
                  )}
                >
                  <Image src={src} alt="" fill sizes="160px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="mt-6 space-y-5 md:mt-0">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-[28px] font-extrabold leading-tight sm:text-4xl">{name}</h1>
              <span
                className={cn(
                  "mt-1.5 shrink-0 rounded-full border px-3 py-1 text-[13px] font-bold",
                  product.in_stock ? "border-line bg-soft text-ink" : "border-red-200 bg-red-50 text-red-700",
                )}
              >
                {product.in_stock ? t.productPage.inStock : t.productPage.outOfStock}
              </span>
            </div>
            {subtitle && <p className="mt-1.5 text-muted">{subtitle}</p>}
            {product.sku && (
              <p className="mt-2 text-xs text-muted">
                {t.productPage.sku}: <span className="font-bold text-ink" dir="ltr">{product.sku}</span>
              </p>
            )}
            <div className="mt-3 flex items-baseline gap-3 border-b border-line pb-5">
              <Price usd={unit} className="text-[28px] font-extrabold" />
              {product.compare_at_price_usd != null && product.compare_at_price_usd > unit && (
                <Price usd={product.compare_at_price_usd} className="text-base text-muted line-through" />
              )}
            </div>
          </div>

          {(product.colors.length > 0 || product.variants.length > 0) && (
            <div className="space-y-5 rounded-3xl border border-line bg-surface p-4 sm:p-5">
              {product.colors.length > 0 && <ColorPills colors={product.colors} value={color} onChange={setColor} />}
              {product.colors.length > 0 && product.variants.length > 0 && <hr className="border-line" />}
              {product.variants.length > 0 && <VariantPills variants={product.variants} value={variant} onChange={setVariant} />}
            </div>
          )}

          {(product.description_ar || product.specs.length > 0) && (
            <div className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
              <h2 className="text-2xl font-extrabold">{t.productPage.specs}</h2>
              {product.description_ar && (
                <p className="mt-3 leading-relaxed text-muted">{pick(product.description_ar, product.description_en)}</p>
              )}
              {product.specs.length > 0 && (
                <dl className="mt-4 divide-y divide-line border-t border-line">
                  {product.specs.map((s) => (
                    <div key={s.label_ar} className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-muted">{pick(s.label_ar, s.label_en)}</dt>
                      <dd className="text-end font-bold">{pick(s.value_ar, s.value_en)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}

          <ul className="grid grid-cols-2 rounded-2xl bg-soft py-4">
            <li className="flex items-center justify-center gap-2 px-2 text-sm font-semibold">
              <Archive className="size-5" strokeWidth={1.6} />
              {t.productPage.trustPackaging}
            </li>
            <li className="flex items-center justify-center gap-2 border-s border-line px-2 text-sm font-semibold">
              <Truck className="size-5" strokeWidth={1.6} />
              {t.productPage.trustDelivery}
            </li>
          </ul>
        </div>
      </main>

      {/* Sticky purchase bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={addToCart}
            disabled={!available}
            className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-ink px-4 font-bold text-white transition-colors hover:bg-ink/90 disabled:bg-ink/40"
          >
            <ShoppingBag className="size-[18px] shrink-0 text-gold" />
            {available ? (
              <>
                <span className="truncate">{t.productPage.addToCart}</span>
                <span aria-hidden>·</span>
                <Price usd={unit * qty} className="whitespace-nowrap" />
              </>
            ) : (
              t.productPage.unavailable
            )}
          </button>
          <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, Math.min(99, n)))} labels={t.cart} />
        </div>
      </div>
    </>
  );
}
