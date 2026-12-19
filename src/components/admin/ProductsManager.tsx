"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Copy, Languages, LoaderCircle, Pencil, Plus, Search, Trash2 } from "lucide-react";
import type { Category, Product } from "@/types/store";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import { Badge, Button, Toggle, api, inputCls } from "./ui";

interface ListResponse {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
}

function PriceCell({ product, onSaved }: { product: Product; onSaved: (p: Product) => void }) {
  const [value, setValue] = useState(String(product.base_price_usd));
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const dirty = Number(value) !== product.base_price_usd;
  async function save() {
    const price = Number(value);
    if (!dirty || !Number.isFinite(price) || price < 0) return setValue(String(product.base_price_usd));
    setBusy(true);
    try {
      const { product: p } = await api<{ product: Product }>(`/api/admin/products/${product.id}`, { method: "PATCH", json: { patch: { base_price_usd: price } } });
      onSaved(p);
      toast("تم تحديث السعر");
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ");
      setValue(String(product.base_price_usd));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex items-center gap-1" dir="ltr">
      <span className="text-muted">$</span>
      <input
        aria-label="السعر"
        type="number"
        min={0}
        step="0.01"
        value={value}
        disabled={busy}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className={cn("h-9 w-24 rounded-lg border bg-surface px-2 text-sm font-bold tabular-nums outline-none focus:border-gold", dirty ? "border-gold" : "border-line")}
      />
      {product.variants.length > 0 && <span className="text-[10px] text-muted">+{product.variants.length}</span>}
    </div>
  );
}

export function ProductsManager({ categories, translateEnabled }: { categories: Category[]; translateEnabled: boolean }) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [cat, setCat] = useState("");
  const [stock, setStock] = useState<"all" | "in" | "out">("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [bulk, setBulk] = useState<{ done: number; total: number } | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);
  useEffect(() => setPage(1), [debounced, cat, stock]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), stock });
    if (debounced) params.set("q", debounced);
    if (cat) params.set("cat", cat);
    try {
      setData(await api<ListResponse>(`/api/admin/products?${params}`));
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ في التحميل");
    } finally {
      setLoading(false);
    }
  }, [page, stock, debounced, cat, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (p: Product) => setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === p.id ? p : x)) } : d));

  async function toggleStock(p: Product, v: boolean) {
    replace({ ...p, in_stock: v });
    try {
      replace((await api<{ product: Product }>(`/api/admin/products/${p.id}`, { method: "PATCH", json: { patch: { in_stock: v } } })).product);
    } catch (e) {
      replace(p);
      toast(e instanceof Error ? e.message : "خطأ");
    }
  }

  async function duplicate(p: Product) {
    try {
      await api(`/api/admin/products/${p.id}/duplicate`, { method: "POST" });
      toast("تم إنشاء نسخة (مخفية حتى تراجعها)");
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ");
    }
  }

  async function remove(p: Product) {
    if (!window.confirm(`حذف "${p.name_ar}" نهائياً؟`)) return;
    try {
      await api(`/api/admin/products/${p.id}`, { method: "DELETE" });
      toast("تم حذف المنتج");
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ");
    }
  }

  async function bulkTranslate() {
    try {
      const { ids } = await api<{ ids: string[] }>("/api/admin/translate/bulk", { method: "POST", json: {} });
      if (ids.length === 0) return toast("كل المنتجات مترجمة");
      setBulk({ done: 0, total: ids.length });
      let failed = 0;
      for (let i = 0; i < ids.length; i++) {
        try {
          await api("/api/admin/translate/bulk", { method: "POST", json: { id: ids[i] } });
        } catch {
          failed++;
        }
        setBulk({ done: i + 1, total: ids.length });
      }
      toast(failed ? `اكتملت الترجمة مع ${failed} أخطاء` : "اكتملت الترجمة الجماعية");
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ");
    } finally {
      setBulk(null);
    }
  }

  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name_ar ?? "—";
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">
          المنتجات {data && <span className="text-base font-semibold text-muted tabular-nums">({data.total})</span>}
        </h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={bulkTranslate} disabled={!translateEnabled || Boolean(bulk)} title={translateEnabled ? "" : "أضف GEMINI_API_KEY"}>
            <Languages className="size-4" />
            ترجمة جماعية
          </Button>
          <Link href="/admin/products/new" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-bold text-white">
            <Plus className="size-4" />
            منتج جديد
          </Link>
        </div>
      </div>

      {bulk && (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="mb-2 flex justify-between text-sm font-semibold">
            <span>جارٍ الترجمة الآلية…</span>
            <span className="tabular-nums">{bulk.done} / {bulk.total}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-gold transition-[width]" style={{ width: `${(bulk.done / bulk.total) * 100}%` }} />
          </div>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-[1fr_200px_160px]">
        <label className="relative">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" />
          <input className={cn(inputCls, "ps-9")} placeholder="ابحث بالاسم أو SKU…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="القسم">
          <option value="">كل الأقسام</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name_ar}</option>
          ))}
        </select>
        <select className={inputCls} value={stock} onChange={(e) => setStock(e.target.value as typeof stock)} aria-label="المخزون">
          <option value="all">كل المخزون</option>
          <option value="in">متوفر</option>
          <option value="out">غير متوفر</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-soft text-xs text-muted">
            <tr className="text-start">
              <th className="p-3 text-start font-semibold">المنتج</th>
              <th className="p-3 text-start font-semibold">القسم</th>
              <th className="p-3 text-start font-semibold">السعر</th>
              <th className="p-3 text-start font-semibold">متوفر</th>
              <th className="p-3 text-start font-semibold">الحالة</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className={cn("divide-y divide-line", loading && "opacity-60")}>
            {data?.items.map((p) => (
              <tr key={p.id}>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-soft">
                      {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="48px" className="object-cover" />}
                    </span>
                    <div className="min-w-0">
                      <Link href={`/admin/products/${p.id}`} className="line-clamp-1 font-bold hover:text-gold">{p.name_ar}</Link>
                      <p className="line-clamp-1 text-xs text-muted" dir="ltr">
                        {p.sku ?? "—"} · {p.name_en || <span className="text-gold">untranslated</span>}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-muted">{catName(p.category_id)}</td>
                <td className="p-3"><PriceCell key={p.base_price_usd} product={p} onSaved={replace} /></td>
                <td className="p-3"><Toggle checked={p.in_stock} onChange={(v) => toggleStock(p, v)} label="متوفر" /></td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {p.is_active ? <Badge tone="green">ظاهر</Badge> : <Badge tone="red">مخفي</Badge>}
                    {p.is_featured && <Badge tone="gold">مميز</Badge>}
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-1">
                    <Link href={`/admin/products/${p.id}`} aria-label="تعديل" className="grid size-9 place-items-center rounded-full hover:bg-soft"><Pencil className="size-4" /></Link>
                    <button type="button" aria-label="نسخ المنتج" onClick={() => duplicate(p)} className="grid size-9 place-items-center rounded-full hover:bg-soft"><Copy className="size-4" /></button>
                    <button type="button" aria-label="حذف" onClick={() => remove(p)} className="grid size-9 place-items-center rounded-full text-red-700 hover:bg-red-50"><Trash2 className="size-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {data && data.items.length === 0 && (
              <tr><td colSpan={6} className="p-10 text-center text-muted">لا توجد منتجات مطابقة</td></tr>
            )}
          </tbody>
        </table>
        {loading && !data && <div className="grid place-items-center p-10"><LoaderCircle className="size-6 animate-spin text-muted" /></div>}
      </div>

      <div className="flex items-center justify-center gap-3 text-sm">
        <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>السابق</Button>
        <span className="tabular-nums text-muted">صفحة {page} من {pages}</span>
        <Button variant="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>التالي</Button>
      </div>
    </div>
  );
}
