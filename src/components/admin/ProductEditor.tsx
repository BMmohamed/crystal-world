"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Languages, LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import type { Category, Product } from "@/types/store";
import type { ProductInput } from "@/lib/admin-schema";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import { ImageUploader } from "./ImageUploader";
import { Button, Card, Field, Toggle, api, inputCls, slugify } from "./ui";

type Draft = ProductInput;

const emptyDraft = (categories: Category[]): Draft => ({
  category_id: categories[0]?.id ?? null,
  sku: null,
  name_ar: "",
  name_en: null,
  slug: "",
  subtitle_ar: null,
  subtitle_en: null,
  description_ar: null,
  description_en: null,
  base_price_usd: 0,
  compare_at_price_usd: null,
  images: [],
  colors: [],
  variants: [],
  specs: [],
  in_stock: true,
  is_featured: false,
  is_active: true,
  sort_order: 0,
});

function fromProduct(p: Product): Draft {
  return {
    category_id: p.category_id,
    sku: p.sku,
    name_ar: p.name_ar,
    name_en: p.name_en ?? null,
    slug: p.slug,
    subtitle_ar: p.subtitle_ar ?? null,
    subtitle_en: p.subtitle_en ?? null,
    description_ar: p.description_ar ?? null,
    description_en: p.description_en ?? null,
    base_price_usd: p.base_price_usd,
    compare_at_price_usd: p.compare_at_price_usd ?? null,
    images: p.images,
    colors: p.colors.map((c) => ({ ...c, name_en: c.name_en ?? null })),
    variants: p.variants.map((v) => ({ ...v, label_en: v.label_en ?? null, detail_ar: v.detail_ar ?? null, detail_en: v.detail_en ?? null })),
    specs: p.specs.map((s) => ({ ...s, label_en: s.label_en ?? null, value_en: s.value_en ?? null })),
    in_stock: p.in_stock,
    is_featured: p.is_featured,
    is_active: p.is_active,
    sort_order: p.sort_order,
  };
}

const n = (v: string) => (v === "" ? 0 : Number(v));
const s = (v: string) => (v.trim() === "" ? null : v);

export function ProductEditor({ product, categories, translateEnabled }: { product: Product | null; categories: Category[]; translateEnabled: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [d, setD] = useState<Draft>(product ? fromProduct(product) : emptyDraft(categories));
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [showEn, setShowEn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((prev) => ({ ...prev, [k]: v }));

  async function translateNow() {
    setTranslating(true);
    setError(null);
    const fields: Record<string, string> = {};
    if (d.name_ar) fields.name = d.name_ar;
    if (d.subtitle_ar) fields.subtitle = d.subtitle_ar;
    if (d.description_ar) fields.description = d.description_ar;
    d.colors.forEach((c, i) => (fields[`color_${i}`] = c.name_ar));
    d.variants.forEach((v, i) => {
      fields[`variant_${i}_label`] = v.label_ar;
      if (v.detail_ar) fields[`variant_${i}_detail`] = v.detail_ar;
    });
    d.specs.forEach((sp, i) => {
      fields[`spec_${i}_label`] = sp.label_ar;
      fields[`spec_${i}_value`] = sp.value_ar;
    });
    try {
      const { translations: t } = await api<{ translations: Record<string, string> }>("/api/admin/translate", { method: "POST", json: { fields } });
      setD((p) => ({
        ...p,
        name_en: t.name ?? p.name_en,
        subtitle_en: t.subtitle ?? p.subtitle_en,
        description_en: t.description ?? p.description_en,
        slug: p.slug || slugify(t.name ?? ""),
        colors: p.colors.map((c, i) => ({ ...c, name_en: t[`color_${i}`] ?? c.name_en })),
        variants: p.variants.map((v, i) => ({ ...v, label_en: t[`variant_${i}_label`] ?? v.label_en, detail_en: t[`variant_${i}_detail`] ?? v.detail_en })),
        specs: p.specs.map((sp, i) => ({ ...sp, label_en: t[`spec_${i}_label`] ?? sp.label_en, value_en: t[`spec_${i}_value`] ?? sp.value_en })),
      }));
      setShowEn(true);
      toast("تمت الترجمة — راجعها قبل الحفظ");
    } catch (e) {
      setError(e instanceof Error ? e.message : "translation_failed");
    } finally {
      setTranslating(false);
    }
  }

  async function save() {
    setSaving(true);
    setError(null);
    const draft = { ...d, slug: d.slug || slugify(d.name_en || d.sku || "") || `product-${Date.now().toString(36)}` };
    try {
      if (product) {
        const { product: saved } = await api<{ product: Product }>(`/api/admin/products/${product.id}`, { method: "PATCH", json: { product: draft, autoTranslate } });
        setD(fromProduct(saved));
        toast("تم حفظ المنتج");
        router.refresh();
      } else {
        const { product: saved } = await api<{ product: Product }>("/api/admin/products", { method: "POST", json: { product: draft, autoTranslate } });
        toast("تمت إضافة المنتج");
        router.replace(`/admin/products/${saved.id}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "save_failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/products" className="text-sm font-semibold text-gold">→ المنتجات</Link>
          <h1 className="text-2xl font-extrabold">{product ? "تعديل منتج" : "منتج جديد"}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <Toggle checked={autoTranslate} onChange={setAutoTranslate} label="ترجمة تلقائية عند الحفظ" disabled={!translateEnabled} />
            ترجمة تلقائية عند الحفظ
          </label>
          <Button variant="outline" onClick={translateNow} disabled={!translateEnabled || translating || !d.name_ar}>
            {translating ? <LoaderCircle className="size-4 animate-spin" /> : <Languages className="size-4" />}
            ترجمة للإنجليزية
          </Button>
        </div>
      </div>
      {!translateEnabled && <p className="rounded-xl bg-soft px-3 py-2 text-xs text-muted">الترجمة الآلية معطلة: أضف GEMINI_API_KEY. الحقول الإنجليزية الفارغة تعرض النص العربي.</p>}

      <Card title="المعلومات الأساسية">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="اسم المنتج (عربي) *">
            <input className={inputCls} value={d.name_ar} onChange={(e) => set("name_ar", e.target.value)} />
          </Field>
          <Field label="القسم">
            <select className={inputCls} value={d.category_id ?? ""} onChange={(e) => set("category_id", e.target.value || null)}>
              <option value="">بدون قسم</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name_ar}</option>
              ))}
            </select>
          </Field>
          <Field label="الوصف المختصر (مثال: 24 قطعة)">
            <input className={inputCls} value={d.subtitle_ar ?? ""} onChange={(e) => set("subtitle_ar", s(e.target.value))} />
          </Field>
          <Field label="رمز المنتج SKU" hint="اختياري، فريد">
            <input className={inputCls} dir="ltr" value={d.sku ?? ""} onChange={(e) => set("sku", s(e.target.value.toUpperCase()))} placeholder="CR-104" />
          </Field>
          <Field label="السعر الأساسي (USD) *">
            <input className={inputCls} dir="ltr" type="number" min={0} step="0.01" value={d.base_price_usd} onChange={(e) => set("base_price_usd", n(e.target.value))} />
          </Field>
          <Field label="السعر قبل الخصم (USD)" hint="اختياري">
            <input className={inputCls} dir="ltr" type="number" min={0} step="0.01" value={d.compare_at_price_usd ?? ""} onChange={(e) => set("compare_at_price_usd", e.target.value === "" ? null : n(e.target.value))} />
          </Field>
          <Field label="الرابط (slug)" hint="يُولَّد تلقائياً" className="sm:col-span-2">
            <input className={inputCls} dir="ltr" value={d.slug} onChange={(e) => set("slug", slugify(e.target.value))} placeholder="gold-rimmed-dinner-set" />
          </Field>
          <Field label="الوصف التفصيلي (عربي)" className="sm:col-span-2">
            <textarea rows={4} className={cn(inputCls, "h-auto py-2.5")} value={d.description_ar ?? ""} onChange={(e) => set("description_ar", s(e.target.value))} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-5 border-t border-line pt-4 text-sm font-semibold">
          {([["in_stock", "متوفر"], ["is_active", "ظاهر في المتجر"], ["is_featured", "مميز"]] as const).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2">
              <Toggle checked={d[k]} onChange={(v) => set(k, v)} label={label} />
              {label}
            </label>
          ))}
          <label className="flex items-center gap-2">
            ترتيب العرض
            <input className={cn(inputCls, "h-9 w-20")} type="number" min={0} value={d.sort_order} onChange={(e) => set("sort_order", Math.max(0, Math.floor(n(e.target.value))))} />
          </label>
        </div>
      </Card>

      <Card title="الصور" actions={<span className="text-xs text-muted">تُضغط تلقائياً إلى WebP بعرض 1200px قبل الرفع</span>}>
        <ImageUploader value={d.images} onChange={(v) => set("images", v)} folder="products" max={12} />
      </Card>

      <Card
        title="الألوان (اختياري)"
        actions={<Button variant="outline" onClick={() => set("colors", [...d.colors, { name_ar: "", name_en: null, hex: "#C59B5F", in_stock: true }])}><Plus className="size-4" />لون</Button>}
      >
        <div className="space-y-2">
          {d.colors.map((c, i) => (
            <div key={i} className="grid grid-cols-[auto_1fr_1fr_auto_auto] items-center gap-2">
              <input type="color" aria-label="لون" value={c.hex} onChange={(e) => set("colors", d.colors.map((x, j) => (j === i ? { ...x, hex: e.target.value.toUpperCase() } : x)))} className="h-10 w-12 cursor-pointer rounded-lg border border-line" />
              <input className={inputCls} placeholder="الاسم بالعربي" value={c.name_ar} onChange={(e) => set("colors", d.colors.map((x, j) => (j === i ? { ...x, name_ar: e.target.value } : x)))} />
              <input className={inputCls} dir="ltr" placeholder="English (optional)" value={c.name_en ?? ""} onChange={(e) => set("colors", d.colors.map((x, j) => (j === i ? { ...x, name_en: s(e.target.value) } : x)))} />
              <Toggle checked={c.in_stock} label="متوفر" onChange={(v) => set("colors", d.colors.map((x, j) => (j === i ? { ...x, in_stock: v } : x)))} />
              <button type="button" aria-label="حذف" onClick={() => set("colors", d.colors.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-full text-red-700 hover:bg-red-50"><Trash2 className="size-4" /></button>
            </div>
          ))}
          {d.colors.length === 0 && <p className="text-sm text-muted">بدون ألوان — يُضاف المنتج للسلة مباشرة.</p>}
        </div>
      </Card>

      <Card
        title="أحجام الطقم / الخيارات (اختياري)"
        actions={<Button variant="outline" onClick={() => set("variants", [...d.variants, { label_ar: "", label_en: null, detail_ar: null, detail_en: null, price_usd: d.base_price_usd, in_stock: true }])}><Plus className="size-4" />خيار</Button>}
      >
        <p className="mb-3 text-xs text-muted">سعر الخيار المختار يحل محل السعر الأساسي.</p>
        <div className="space-y-3">
          {d.variants.map((v, i) => {
            const up = (patch: Partial<Draft["variants"][number]>) => set("variants", d.variants.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <div key={i} className="grid gap-2 rounded-xl border border-line bg-soft/50 p-2.5 sm:grid-cols-[1fr_1fr_1fr_1fr_110px_auto_auto] sm:items-center">
                <input className={inputCls} placeholder="مثال: 6 أشخاص" value={v.label_ar} onChange={(e) => up({ label_ar: e.target.value })} />
                <input className={inputCls} dir="ltr" placeholder="6 Persons" value={v.label_en ?? ""} onChange={(e) => up({ label_en: s(e.target.value) })} />
                <input className={inputCls} placeholder="التفصيل: 24 قطعة" value={v.detail_ar ?? ""} onChange={(e) => up({ detail_ar: s(e.target.value) })} />
                <input className={inputCls} dir="ltr" placeholder="24 Pieces" value={v.detail_en ?? ""} onChange={(e) => up({ detail_en: s(e.target.value) })} />
                <input className={inputCls} dir="ltr" type="number" min={0} step="0.01" aria-label="السعر" value={v.price_usd} onChange={(e) => up({ price_usd: n(e.target.value) })} />
                <Toggle checked={v.in_stock} label="متوفر" onChange={(x) => up({ in_stock: x })} />
                <button type="button" aria-label="حذف" onClick={() => set("variants", d.variants.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-full text-red-700 hover:bg-red-50"><Trash2 className="size-4" /></button>
              </div>
            );
          })}
        </div>
      </Card>

      <Card
        title="المواصفات (اختياري)"
        actions={<Button variant="outline" onClick={() => set("specs", [...d.specs, { label_ar: "", label_en: null, value_ar: "", value_en: null }])}><Plus className="size-4" />مواصفة</Button>}
      >
        <div className="space-y-2">
          {d.specs.map((sp, i) => {
            const up = (patch: Partial<Draft["specs"][number]>) => set("specs", d.specs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_1fr_auto] sm:items-center">
                <input className={inputCls} placeholder="الخامة" value={sp.label_ar} onChange={(e) => up({ label_ar: e.target.value })} />
                <input className={inputCls} placeholder="بورسلان فاخر" value={sp.value_ar} onChange={(e) => up({ value_ar: e.target.value })} />
                <input className={inputCls} dir="ltr" placeholder="Material" value={sp.label_en ?? ""} onChange={(e) => up({ label_en: s(e.target.value) })} />
                <input className={inputCls} dir="ltr" placeholder="Fine Porcelain" value={sp.value_en ?? ""} onChange={(e) => up({ value_en: s(e.target.value) })} />
                <button type="button" aria-label="حذف" onClick={() => set("specs", d.specs.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-full text-red-700 hover:bg-red-50"><Trash2 className="size-4" /></button>
              </div>
            );
          })}
        </div>
      </Card>

      <section className="rounded-2xl border border-line bg-surface">
        <button type="button" onClick={() => setShowEn((v) => !v)} className="flex w-full items-center justify-between p-4 text-start sm:p-5">
          <span>
            <span className="block text-lg font-extrabold">الحقول الإنجليزية (اختيارية)</span>
            <span className="text-xs text-muted">إن تُركت فارغة يظهر النص العربي في الوضع الإنجليزي.</span>
          </span>
          <ChevronDown className={cn("size-5 transition-transform", showEn && "rotate-180")} />
        </button>
        {showEn && (
          <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 sm:p-5" dir="ltr">
            <Field label="Name (English)">
              <input className={inputCls} value={d.name_en ?? ""} onChange={(e) => set("name_en", s(e.target.value))} />
            </Field>
            <Field label="Subtitle (English)">
              <input className={inputCls} value={d.subtitle_en ?? ""} onChange={(e) => set("subtitle_en", s(e.target.value))} />
            </Field>
            <Field label="Description (English)" className="sm:col-span-2">
              <textarea rows={4} className={cn(inputCls, "h-auto py-2.5")} value={d.description_en ?? ""} onChange={(e) => set("description_en", s(e.target.value))} />
            </Field>
          </div>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur md:start-64">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <p className="min-w-0 truncate text-sm font-semibold text-red-700" role="alert">{error}</p>
          <Button variant="primary" onClick={save} disabled={saving || d.name_ar.trim().length < 2} className="h-11 px-6">
            {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
            {saving ? "جارٍ الحفظ…" : "حفظ المنتج"}
          </Button>
        </div>
      </div>
    </div>
  );
}
