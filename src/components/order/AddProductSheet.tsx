"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowLeft, LoaderCircle, Plus, Search } from "lucide-react";
import type { ProductCardData, ProductColor, ProductVariant } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { Sheet } from "@/components/ui/Sheet";
import { formatUsd } from "@/lib/currency";
import { ColorPills, QtyStepper, VariantPills, firstAvailable } from "@/components/product/OptionPickers";

export interface PickedLine {
  product: ProductCardData;
  color: ProductColor | null;
  variant: ProductVariant | null;
  quantity: number;
}

/**
 * "Add another product" picker for a pending order: live search (300ms debounce) over active,
 * in-stock products via the paginated /api/products endpoint, then color/variant/qty.
 * Prices shown are estimates; the server re-prices every line on save.
 */
export function AddProductSheet({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (line: PickedLine) => void }) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<ProductCardData | null>(null);

  // Start fresh each time it opens.
  useEffect(() => {
    if (open) setSelected(null);
  }, [open]);

  return (
    <Sheet open={open} onClose={onClose} title={t.order.addProductTitle} desktop="dialog">
      {selected ? (
        <OptionsStep
          key={selected.id}
          product={selected}
          onBack={() => setSelected(null)}
          onAdd={(line) => {
            onAdd(line);
            onClose();
          }}
        />
      ) : (
        <SearchStep open={open} onPick={setSelected} />
      )}
    </Sheet>
  );
}

function SearchStep({ open, onPick }: { open: boolean; onPick: (p: ProductCardData) => void }) {
  const { t, pick } = useI18n();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<ProductCardData[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ inStock: "1" });
        if (q.trim()) params.set("q", q.trim());
        const res = await fetch(`/api/products?${params}`, { signal: ctrl.signal });
        const data = await res.json();
        setItems(data.items ?? []);
      } catch {
        if (!ctrl.signal.aborted) setItems([]);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, open]);

  return (
    <div className="space-y-3 p-4">
      <label className="flex h-12 items-center gap-2.5 rounded-2xl border border-line bg-surface px-4 focus-within:border-gold">
        <Search className="size-5 shrink-0 text-muted" strokeWidth={1.8} />
        <input
          type="search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.order.searchProducts}
          aria-label={t.order.searchProducts}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
        />
        {loading && <LoaderCircle className="size-4 shrink-0 animate-spin text-muted" />}
      </label>
      {items && items.length === 0 && !loading && <p className="py-8 text-center text-sm text-muted">{t.order.noProducts}</p>}
      <ul className="space-y-2">
        {items?.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="flex w-full items-center gap-3 rounded-2xl border border-line bg-soft p-2.5 text-start transition-colors hover:border-gold"
            >
              <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-surface">
                {p.image && <Image src={p.image} alt="" fill sizes="48px" className="object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 font-bold">{pick(p.name_ar, p.name_en)}</span>
                <span className="block text-[13px] text-muted">{[pick(p.subtitle_ar, p.subtitle_en), p.sku].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="shrink-0 font-bold tabular-nums">{formatUsd(p.base_price_usd)}</span>
              <Plus className="size-4 shrink-0 text-gold" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OptionsStep({ product, onBack, onAdd }: { product: ProductCardData; onBack: () => void; onAdd: (line: PickedLine) => void }) {
  const { t, pick } = useI18n();
  const [color, setColor] = useState<ProductColor | null>(firstAvailable(product.colors));
  const [variant, setVariant] = useState<ProductVariant | null>(firstAvailable(product.variants));
  const [qty, setQty] = useState(1);
  const unit = variant?.price_usd ?? product.base_price_usd;
  const ready = (product.colors.length === 0 || color) && (product.variants.length === 0 || variant);

  return (
    <div className="space-y-5 p-5">
      <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t.common.back}
      </button>
      <div className="flex items-center gap-3.5">
        <span className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-soft">
          {product.image && <Image src={product.image} alt="" fill sizes="80px" className="object-cover" />}
        </span>
        <div className="min-w-0">
          <p className="line-clamp-2 font-bold leading-snug">{pick(product.name_ar, product.name_en)}</p>
          <p className="mt-1 text-lg font-extrabold tabular-nums">{formatUsd(unit)}</p>
        </div>
      </div>
      {product.colors.length > 0 && <ColorPills colors={product.colors} value={color} onChange={setColor} />}
      {product.variants.length > 0 && <VariantPills variants={product.variants} value={variant} onChange={setVariant} />}
      <div className="flex items-center gap-3 pt-1">
        <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, Math.min(99, n)))} labels={t.cart} />
        <button
          type="button"
          disabled={!ready}
          onClick={() => onAdd({ product, color, variant, quantity: qty })}
          className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-ink font-bold text-white transition-colors hover:bg-ink/90 disabled:opacity-50"
        >
          <Plus className="size-[18px] text-gold" />
          {t.order.addToOrder}
          <span aria-hidden>·</span>
          <span className="tabular-nums">{formatUsd(unit * qty)}</span>
        </button>
      </div>
    </div>
  );
}
