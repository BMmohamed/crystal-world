"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import type { Category } from "@/types/store";
import type { CategoryInput } from "@/lib/admin-schema";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { ImageUploader } from "./ImageUploader";
import { Badge, Button, Field, Toggle, api, inputCls, slugify } from "./ui";

const empty: CategoryInput = { name_ar: "", name_en: null, slug: "", image_url: null, sort_order: 0, is_active: true };

export function CategoriesManager({ initial, translateEnabled }: { initial: Category[]; translateEnabled: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState<{ id: string | null; draft: CategoryInput } | null>(null);
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = (c: Category | null) => {
    setError(null);
    setEditing(
      c
        ? { id: c.id, draft: { name_ar: c.name_ar, name_en: c.name_en ?? null, slug: c.slug, image_url: c.image_url, sort_order: c.sort_order, is_active: c.is_active } }
        : { id: null, draft: { ...empty, sort_order: items.length + 1 } },
    );
  };

  async function save() {
    if (!editing) return;
    setBusy(true);
    setError(null);
    const draft = { ...editing.draft, slug: editing.draft.slug || slugify(editing.draft.name_en ?? "") || `cat-${Date.now().toString(36)}` };
    try {
      const { category } = editing.id
        ? await api<{ category: Category }>(`/api/admin/categories/${editing.id}`, { method: "PATCH", json: { category: draft, autoTranslate } })
        : await api<{ category: Category }>("/api/admin/categories", { method: "POST", json: { category: draft, autoTranslate } });
      setItems((list) => (editing.id ? list.map((c) => (c.id === category.id ? category : c)) : [...list, category]).sort((a, b) => a.sort_order - b.sort_order));
      setEditing(null);
      toast("تم حفظ القسم");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطأ");
    } finally {
      setBusy(false);
    }
  }

  async function quickToggle(c: Category, is_active: boolean) {
    try {
      const { category } = await api<{ category: Category }>(`/api/admin/categories/${c.id}`, {
        method: "PATCH",
        json: { category: { name_ar: c.name_ar, name_en: c.name_en ?? null, slug: c.slug, image_url: c.image_url, sort_order: c.sort_order, is_active }, autoTranslate: false },
      });
      setItems((list) => list.map((x) => (x.id === c.id ? category : x)));
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ");
    }
  }

  async function remove(c: Category) {
    if (!window.confirm(`حذف القسم "${c.name_ar}"؟ تبقى منتجاته بدون قسم.`)) return;
    try {
      await api(`/api/admin/categories/${c.id}`, { method: "DELETE" });
      setItems((list) => list.filter((x) => x.id !== c.id));
      toast("تم حذف القسم");
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ");
    }
  }

  const set = <K extends keyof CategoryInput>(k: K, v: CategoryInput[K]) => setEditing((e) => (e ? { ...e, draft: { ...e.draft, [k]: v } } : e));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">الأقسام</h1>
        <Button onClick={() => open(null)}><Plus className="size-4" />قسم جديد</Button>
      </div>
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-soft">
              {c.image_url && <Image src={c.image_url} alt="" fill sizes="56px" className="object-cover" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{c.name_ar} <span className="text-xs text-muted tabular-nums">#{c.sort_order}</span></p>
              <p className="truncate text-xs text-muted" dir="ltr">{c.name_en || "untranslated"} · /{c.slug}</p>
              {!c.is_active && <Badge tone="red">مخفي</Badge>}
            </div>
            <Toggle checked={c.is_active} onChange={(v) => quickToggle(c, v)} label="ظاهر" />
            <button type="button" aria-label="تعديل" onClick={() => open(c)} className="grid size-9 place-items-center rounded-full hover:bg-soft"><Pencil className="size-4" /></button>
            <button type="button" aria-label="حذف" onClick={() => remove(c)} className="grid size-9 place-items-center rounded-full text-red-700 hover:bg-red-50"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>

      <Sheet open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "تعديل قسم" : "قسم جديد"} desktop="dialog">
        {editing && (
          <div className="space-y-3 p-5">
            <Field label="الاسم بالعربي *">
              <input className={inputCls} value={editing.draft.name_ar} onChange={(e) => set("name_ar", e.target.value)} />
            </Field>
            <Field label="الاسم بالإنجليزي" hint="اختياري">
              <input className={inputCls} dir="ltr" value={editing.draft.name_en ?? ""} onChange={(e) => set("name_en", e.target.value || null)} />
            </Field>
            <div className="grid grid-cols-[1fr_110px] gap-3">
              <Field label="الرابط (slug)">
                <input className={inputCls} dir="ltr" value={editing.draft.slug} onChange={(e) => set("slug", slugify(e.target.value))} />
              </Field>
              <Field label="الترتيب">
                <input className={inputCls} type="number" min={0} value={editing.draft.sort_order} onChange={(e) => set("sort_order", Math.max(0, Number(e.target.value) || 0))} />
              </Field>
            </div>
            <Field label="الصورة">
              <ImageUploader value={editing.draft.image_url ? [editing.draft.image_url] : []} onChange={(v) => set("image_url", v[0] ?? null)} folder="categories" multiple={false} />
            </Field>
            <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">
              <label className="flex items-center gap-2"><Toggle checked={editing.draft.is_active} onChange={(v) => set("is_active", v)} label="ظاهر" />ظاهر</label>
              <label className="flex items-center gap-2"><Toggle checked={autoTranslate} onChange={setAutoTranslate} label="ترجمة تلقائية" disabled={!translateEnabled} />ترجمة تلقائية للاسم الإنجليزي الفارغ</label>
            </div>
            {error && <p className="text-sm font-semibold text-red-700">{error}</p>}
            <Button onClick={save} disabled={busy || editing.draft.name_ar.trim().length < 2} className="h-11 w-full">
              {busy && <LoaderCircle className="size-4 animate-spin" />}
              حفظ
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
