"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, Menu, ShoppingBag } from "lucide-react";
import type { Category, StoreSettings } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { Logo } from "@/components/ui/Logo";
import { NavDrawer } from "./NavDrawer";
import { useCart } from "@/components/cart/CartContext";
import { useWishlist } from "./WishlistContext";

export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -top-1 -start-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[10px] font-bold leading-none text-white tabular-nums ring-2 ring-ivory">
      {count > 99 ? "99+" : count}
    </span>
  );
}

const iconBtn =
  "relative grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-gold";

export function Header({
  settings,
  categories,
}: {
  settings: StoreSettings;
  categories: Category[];
}) {
  const cart = useCart();
  const wishlist = useWishlist();
  const cartCount = cart.hydrated ? cart.count : 0;
  const wishlistCount = wishlist.hydrated ? wishlist.count : 0;
  const { t, pick } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const storeName = pick(settings.store_name_ar, settings.store_name_en);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ivory/90 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center px-2.5 sm:px-4">
          <div className="flex items-center gap-0.5 justify-self-start">
            <button type="button" className={iconBtn} aria-label={t.header.openMenu} onClick={() => setMenuOpen(true)}>
              <Menu className="size-6" strokeWidth={1.8} />
            </button>
            <Link href="/wishlist" className={iconBtn} aria-label={t.header.wishlist}>
              <Heart className="size-[22px]" strokeWidth={1.8} />
              <CountBadge count={wishlistCount} />
            </Link>
          </div>

          <Link href="/" className="flex min-w-0 items-center gap-2 justify-self-center min-[380px]:gap-2.5" aria-label={t.header.home}>
            <Logo src={settings.logo_url} alt={storeName} size={40} />
            <span className="min-w-0 truncate text-lg font-bold tracking-tight min-[380px]:text-xl sm:text-2xl">{storeName}</span>
          </Link>

          <div className="justify-self-end">
            <button type="button" className={iconBtn} aria-label={t.header.cart} onClick={cart.open}>
              <ShoppingBag className="size-[22px]" strokeWidth={1.8} />
              <CountBadge count={cartCount} />
            </button>
          </div>
        </div>
      </header>
      <NavDrawer open={menuOpen} onClose={() => setMenuOpen(false)} settings={settings} categories={categories} />
    </>
  );
}
