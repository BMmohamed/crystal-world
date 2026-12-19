"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ProductCardData, ProductColor, ProductVariant } from "@/types/store";

export const CART_STORAGE_KEY = "crystal_cart_v1";
export const MAX_QTY = 99;

export interface CartLine {
  /** `${productId}__${colorNameAr ?? ''}__${variantLabelAr ?? ''}` */
  key: string;
  productId: string;
  slug: string;
  sku: string | null;
  name_ar: string;
  name_en?: string | null;
  image: string | null;
  color: Pick<ProductColor, "name_ar" | "name_en" | "hex"> | null;
  variant: Pick<ProductVariant, "label_ar" | "label_en" | "detail_ar" | "detail_en"> | null;
  /** Display only — the server recomputes every price at checkout. */
  unitPriceUsd: number;
  quantity: number;
}

export function lineKey(productId: string, colorNameAr?: string | null, variantLabelAr?: string | null): string {
  return `${productId}__${colorNameAr ?? ""}__${variantLabelAr ?? ""}`;
}

export function buildLine(
  product: Pick<ProductCardData, "id" | "slug" | "sku" | "name_ar" | "name_en" | "image" | "base_price_usd">,
  color: ProductColor | null,
  variant: ProductVariant | null,
  quantity: number,
): CartLine {
  return {
    key: lineKey(product.id, color?.name_ar, variant?.label_ar),
    productId: product.id,
    slug: product.slug,
    sku: product.sku,
    name_ar: product.name_ar,
    name_en: product.name_en,
    image: product.image,
    color: color ? { name_ar: color.name_ar, name_en: color.name_en, hex: color.hex } : null,
    variant: variant
      ? { label_ar: variant.label_ar, label_en: variant.label_en, detail_ar: variant.detail_ar, detail_en: variant.detail_en }
      : null,
    unitPriceUsd: variant?.price_usd ?? product.base_price_usd,
    quantity,
  };
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  totalUsd: number;
  hydrated: boolean;
  add: (line: CartLine) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function clampQty(n: number): number {
  return Math.max(1, Math.min(MAX_QTY, Math.floor(n) || 1));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
      if (Array.isArray(parsed)) setLines(parsed.filter((l) => l && typeof l.key === "string" && l.quantity > 0));
    } catch {
      // Corrupt storage: start empty.
    }
    setHydrated(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== CART_STORAGE_KEY) return;
      try {
        setLines(e.newValue ? JSON.parse(e.newValue) : []);
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, hydrated]);

  const add = useCallback((line: CartLine) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.key === line.key);
      if (existing) {
        return prev.map((l) => (l.key === line.key ? { ...l, ...line, quantity: clampQty(l.quantity + line.quantity) } : l));
      }
      return [...prev, { ...line, quantity: clampQty(line.quantity) }];
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, quantity: clampQty(quantity) } : l)));
  }, []);

  const remove = useCallback((key: string) => setLines((prev) => prev.filter((l) => l.key !== key)), []);
  const clear = useCallback(() => setLines([]), []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    const count = lines.reduce((n, l) => n + l.quantity, 0);
    const totalUsd = Math.round(lines.reduce((sum, l) => sum + l.unitPriceUsd * l.quantity, 0) * 100) / 100;
    return { lines, count, totalUsd, hydrated, add, setQuantity, remove, clear, isOpen, open, close };
  }, [lines, hydrated, add, setQuantity, remove, clear, isOpen, open, close]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
