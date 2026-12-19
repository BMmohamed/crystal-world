"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ProductCardData } from "@/types/store";

export const WISHLIST_STORAGE_KEY = "crystal_wishlist_v1";

interface WishlistContextValue {
  items: ProductCardData[];
  count: number;
  hydrated: boolean;
  has: (productId: string) => boolean;
  /** Returns true when the product is now in the wishlist. */
  toggle: (product: ProductCardData) => boolean;
  remove: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ProductCardData[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setItems(parsed);
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, hydrated]);

  const has = useCallback((id: string) => items.some((p) => p.id === id), [items]);

  const toggle = useCallback(
    (product: ProductCardData) => {
      const exists = items.some((p) => p.id === product.id);
      setItems((prev) => (exists ? prev.filter((p) => p.id !== product.id) : [product, ...prev]));
      return !exists;
    },
    [items],
  );

  const remove = useCallback((id: string) => setItems((prev) => prev.filter((p) => p.id !== id)), []);

  const value = useMemo(
    () => ({ items, count: items.length, hydrated, has, toggle, remove }),
    [items, hydrated, has, toggle, remove],
  );
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside <WishlistProvider>");
  return ctx;
}
