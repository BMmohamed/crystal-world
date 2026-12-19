"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useCallback, useContext, useState } from "react";
import { ShoppingBag } from "lucide-react";
import type { ProductCardData, ProductColor, ProductVariant } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { buildLine, useCart } from "@/components/cart/CartContext";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { Price } from "@/components/ui/Price";
import { ColorPills, QtyStepper, VariantPills, firstAvailable } from "./OptionPickers";

const QuickAddContext = createContext<((product: ProductCardData) => void) | null>(null);

/**
 * Smart quick-add (`+`): simple products go straight to the cart with a toast;
 * products with colors or variants open the QuickAddModal bottom sheet.
 */
export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const { add } = useCart();
  const toast = useToast();
  const { t } = useI18n();
  const [product, setProduct] = useState<ProductCardData | null>(null);
  const [open, setOpen] = useState(false);

  const quickAdd = useCallback(
    (p: ProductCardData) => {
      if (!p.in_stock) return;
      if (p.colors.length === 0 && p.variants.length === 0) {
        add(buildLine(p, null, null, 1));
        toast(t.cart.added);
        return;
      }
      setProduct(p);
      setOpen(true);
    },
    [add, toast, t],
  );

  return (
    <QuickAddContext.Provider value={quickAdd}>
      {children}
      <QuickAddModal product={product} open={open} onClose={() => setOpen(false)} />
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd(): (product: ProductCardData) => void {
  const ctx = useContext(QuickAddContext);
  if (!ctx) throw new Error("useQuickAdd must be used inside <QuickAddProvider>");
  return ctx;
}

function QuickAddModal({ product, open, onClose }: { product: ProductCardData | null; open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Sheet open={open} onClose={onClose} title={t.quickAdd.title} desktop="dialog">
      {/* Keyed so selections reset for each product. */}
      {product && <QuickAddBody key={product.id} product={product} onDone={onClose} />}
    </Sheet>
  );
}

function QuickAddBody({ product, onDone }: { product: ProductCardData; onDone: () => void }) {
  const { t, pick } = useI18n();
  const { add } = useCart();
  const toast = useToast();
  const [color, setColor] = useState<ProductColor | null>(firstAvailable(product.colors));
  const [variant, setVariant] = useState<ProductVariant | null>(firstAvailable(product.variants));
  const [qty, setQty] = useState(1);
  const unit = variant?.price_usd ?? product.base_price_usd;
  const ready = (product.colors.length === 0 || color) && (product.variants.length === 0 || variant);

  return (
    <div className="space-y-5 p-5">
      <div className="flex items-center gap-3.5">
        <span className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-soft">
          {product.image && <Image src={product.image} alt="" fill sizes="80px" className="object-cover" />}
        </span>
        <div className="min-w-0">
          <p className="line-clamp-2 font-bold leading-snug">{pick(product.name_ar, product.name_en)}</p>
          <Price usd={unit} className="mt-1 block text-lg font-extrabold" />
          <Link href={`/product/${product.slug}`} onClick={onDone} className="text-xs font-semibold text-gold hover:text-gold-hover">
            {t.quickAdd.details}
          </Link>
        </div>
      </div>
      {product.colors.length > 0 && <ColorPills colors={product.colors} value={color} onChange={setColor} />}
      {product.variants.length > 0 && <VariantPills variants={product.variants} value={variant} onChange={setVariant} />}
      <div className="flex items-center gap-3 pt-1">
        <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, Math.min(99, n)))} labels={t.cart} />
        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            add(buildLine(product, color, variant, qty));
            toast(t.cart.added);
            onDone();
          }}
          className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-ink font-bold text-white transition-colors hover:bg-ink/90 disabled:opacity-50"
        >
          <ShoppingBag className="size-[18px] text-gold" />
          {t.quickAdd.confirm}
          <span aria-hidden>·</span>
          <Price usd={unit * qty} />
        </button>
      </div>
    </div>
  );
}
