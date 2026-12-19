"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Save } from "lucide-react";
import type { StoreSettings } from "@/types/store";
import type { SettingsInput } from "@/lib/admin-schema";
import { useToast } from "@/components/ui/Toast";
import { formatSyp, usdToSyp } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { ImageUploader } from "./ImageUploader";
import { Button, Card, Field, api, inputCls } from "./ui";

function toInput(s: StoreSettings): SettingsInput {
  return {
    store_name_ar: s.store_name_ar,
    store_name_en: s.store_name_en ?? null,
    announcement_ar: s.announcement_ar,
    announcement_en: s.announcement_en ?? null,
    hero_badge_ar: s.hero_badge_ar,
    hero_badge_en: s.hero_badge_en ?? null,
    hero_title_ar: s.hero_title_ar,
    hero_title_en: s.hero_title_en ?? null,
    logo_url: s.logo_url,
    hero_image_url: s.hero_image_url,
    whatsapp_number: s.whatsapp_number,
    usd_to_syp_rate: s.usd_to_syp_rate,
    default_currency: s.default_currency,
    instagram_url: s.instagram_url,
    facebook_url: s.facebook_url,
  };
}

const PAIRS: Array<[keyof SettingsInput, keyof SettingsInput, string, boolean?]> = [
  ["store_name_ar", "store_name_en", "اسم المتجر"],
  ["announcement_ar", "announcement_en", "شريط الإعلان العلوي"],
  ["hero_badge_ar", "hero_badge_en", "عنوان صغير فوق البانر"],
  ["hero_title_ar", "hero_title_en", "عنوان البانر (سطر جديد = Enter)", true],
];

export function SettingsForm({ initial }: { initial: StoreSettings }) {
  const toast = useToast();
  const router = useRouter();
  const [d, setD] = useState<SettingsInput>(toInput(initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof SettingsInput>(k: K, v: SettingsInput[K]) => setD((p) => ({ ...p, [k]: v }));

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const { settings } = await api<{ settings: StoreSettings }>("/api/admin/settings", { method: "PATCH", json: { settings: d } });
      setD(toInput(settings));
      toast("تم حفظ الإعدادات");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطأ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <h1 className="text-2xl font-extrabold">إعدادات المتجر</h1>

      <Card title="النصوص (عربي / إنجليزي)">
        <div className="space-y-3">
          {PAIRS.map(([ar, en, label, multi]) => (
            <div key={ar} className="grid gap-3 sm:grid-cols-2">
              <Field label={`${label} — عربي`}>
                {multi ? (
                  <textarea rows={2} className={cn(inputCls, "h-auto py-2")} value={String(d[ar] ?? "")} onChange={(e) => set(ar, e.target.value as never)} />
                ) : (
                  <input className={inputCls} value={String(d[ar] ?? "")} onChange={(e) => set(ar, e.target.value as never)} />
                )}
              </Field>
              <Field label={`${label} — English`} hint="اختياري">
                {multi ? (
                  <textarea rows={2} dir="ltr" className={cn(inputCls, "h-auto py-2")} value={String(d[en] ?? "")} onChange={(e) => set(en, (e.target.value || null) as never)} />
                ) : (
                  <input dir="ltr" className={inputCls} value={String(d[en] ?? "")} onChange={(e) => set(en, (e.target.value || null) as never)} />
                )}
              </Field>
            </div>
          ))}
        </div>
      </Card>

      <Card title="الشعار وصورة البانر">
        <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
          <Field label="الشعار (دائري)">
            <ImageUploader value={d.logo_url ? [d.logo_url] : []} onChange={(v) => set("logo_url", v[0] ?? null)} folder="branding" multiple={false} />
          </Field>
          <Field label="صورة البانر">
            <ImageUploader value={d.hero_image_url ? [d.hero_image_url] : []} onChange={(v) => set("hero_image_url", v[0] ?? null)} folder="branding" multiple={false} aspect="aspect-[16/9]" />
          </Field>
        </div>
      </Card>

      <Card title="العملة والتواصل">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="سعر صرف الدولار (ل.س)" hint={<span className="tabular-nums">مثال: $145 = {formatSyp(usdToSyp(145, d.usd_to_syp_rate || 0), "ar")}</span>}>
            <input className={inputCls} dir="ltr" type="number" min={1} value={d.usd_to_syp_rate} onChange={(e) => set("usd_to_syp_rate", Number(e.target.value) || 0)} />
          </Field>
          <Field label="العملة الافتراضية">
            <select className={inputCls} value={d.default_currency} onChange={(e) => set("default_currency", e.target.value as "USD" | "SYP")}>
              <option value="USD">USD</option>
              <option value="SYP">ل.س</option>
            </select>
          </Field>
          <Field label="رقم واتساب" hint="أرقام دولية بدون + (مثال 9639XXXXXXXX)">
            <input className={inputCls} dir="ltr" inputMode="numeric" value={d.whatsapp_number} onChange={(e) => set("whatsapp_number", e.target.value.replace(/\D/g, ""))} />
          </Field>
          <div />
          <Field label="Instagram">
            <input className={inputCls} dir="ltr" value={d.instagram_url ?? ""} onChange={(e) => set("instagram_url", e.target.value || null)} />
          </Field>
          <Field label="Facebook">
            <input className={inputCls} dir="ltr" value={d.facebook_url ?? ""} onChange={(e) => set("facebook_url", e.target.value || null)} />
          </Field>
        </div>
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur md:start-64">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <p className="min-w-0 truncate text-sm font-semibold text-red-700" role="alert">{error}</p>
          <Button onClick={save} disabled={busy} className="h-11 px-6">
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
            حفظ الإعدادات
          </Button>
        </div>
      </div>
    </div>
  );
}
