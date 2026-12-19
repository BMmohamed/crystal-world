"use client";

import { useRef, useState } from "react";
import { AlertTriangle, DatabaseBackup, FileSpreadsheet, FileUp, LoaderCircle, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { Badge, Button, Card, Toggle } from "./ui";
import type { RestorePlan } from "@/lib/backup";

/** Vercel rejects request bodies above ~4.5 MB. */
const MAX_UPLOAD = 4.4 * 1024 * 1024;

async function download(url: string, fallbackName: string): Promise<void> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error ?? `HTTP ${res.status}`);
  }
  const name = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? fallbackName;
  const href = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function BackupManager() {
  const toast = useToast();
  const [busy, setBusy] = useState<"json" | "csv" | "preview" | "restore" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<{ name: string; data: unknown } | null>(null);
  const [plan, setPlan] = useState<RestorePlan | null>(null);
  const [includeOrders, setIncludeOrders] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function run(kind: "json" | "csv") {
    setBusy(kind);
    setError(null);
    try {
      if (kind === "json") await download("/api/admin/backup/export", "crystal-backup.json");
      else await download("/api/admin/backup/products-csv", "crystal-products.csv");
      toast("تم تنزيل الملف");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  async function post(data: unknown, withOrders: boolean, confirm: boolean) {
    const res = await fetch("/api/admin/backup/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ file: data, include_orders: withOrders, confirm }),
    });
    const body = await res.json().catch(() => ({}));
    if (body?.plan) setPlan(body.plan);
    if (!res.ok) {
      const issues = Array.isArray(body?.issues) ? ` (${body.issues.slice(0, 3).join("، ")})` : "";
      throw new Error(body?.error === "conflicts" ? "يوجد تعارضات تمنع الاستعادة" : `${body?.error ?? res.status}${issues}`);
    }
    return body;
  }

  async function preview(data: unknown, withOrders: boolean) {
    setBusy("preview");
    setError(null);
    setUnderstood(false);
    try {
      await post(data, withOrders, false);
    } catch (e) {
      setPlan(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  async function onPick(f: File | undefined) {
    setPlan(null);
    setError(null);
    setFile(null);
    if (!f) return;
    if (f.size > MAX_UPLOAD) {
      setError("الملف أكبر من 4.4 ميغابايت (حد الرفع على Vercel). جرّب الاستعادة بدون الطلبات من نسخة أحدث، أو تواصل مع المطوّر.");
      return;
    }
    try {
      const data = JSON.parse(await f.text());
      if (data?.format !== "crystal-backup") throw new Error("هذا ليس ملف نسخة احتياطية من عالم الكريستال");
      setFile({ name: f.name, data });
      await preview(data, includeOrders);
    } catch (e) {
      setError(e instanceof SyntaxError ? "الملف ليس JSON صالحاً" : e instanceof Error ? e.message : String(e));
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function restore() {
    if (!file || !plan) return;
    setBusy("restore");
    setError(null);
    try {
      await post(file.data, includeOrders, true);
      toast("تمت الاستعادة بنجاح");
      setFile(null);
      setPlan(null);
      setUnderstood(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  const rows = plan
    ? ([
        ["الأقسام", plan.tables.categories],
        ["المنتجات", plan.tables.products],
        ...(plan.include_orders ? [["الطلبات", plan.tables.orders] as const] : []),
      ] as const)
    : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">النسخ الاحتياطي والاستعادة</h1>
        <p className="mt-1 text-sm text-muted">نزّل نسخة كاملة من بيانات المتجر بشكل دوري، واحتفظ بها خارج الموقع.</p>
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}

      <Card title="تنزيل نسخة احتياطية">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-soft p-4">
            <p className="flex items-center gap-2 font-bold">
              <DatabaseBackup className="size-5 text-gold" />
              نسخة كاملة (JSON)
            </p>
            <p className="mt-1 text-sm text-muted">الإعدادات والأقسام والمنتجات والطلبات في ملف واحد، ويمكن استعادته من هنا.</p>
            <Button className="mt-3 w-full" onClick={() => run("json")} disabled={busy !== null}>
              {busy === "json" && <LoaderCircle className="size-4 animate-spin" />}
              تنزيل النسخة الكاملة
            </Button>
          </div>
          <div className="rounded-2xl border border-line bg-soft p-4">
            <p className="flex items-center gap-2 font-bold">
              <FileSpreadsheet className="size-5 text-gold" />
              المنتجات (CSV / Excel)
            </p>
            <p className="mt-1 text-sm text-muted">قائمة المنتجات بالعربية والإنجليزية والأسعار والمخزون وروابط الصور، وتفتح مباشرة في Excel.</p>
            <Button variant="outline" className="mt-3 w-full" onClick={() => run("csv")} disabled={busy !== null}>
              {busy === "csv" && <LoaderCircle className="size-4 animate-spin" />}
              تنزيل ملف المنتجات
            </Button>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">
          الصور نفسها لا تُضمَّن في الملف (فقط روابطها). لنسخ الصور أيضاً شغّل <code dir="ltr">npm run backup</code> على جهازك.
        </p>
      </Card>

      <Card title="استعادة من نسخة احتياطية">
        <p className="text-sm text-muted">
          تُحدَّث العناصر الموجودة وتُضاف المفقودة بنفس معرّفاتها وروابطها. لا يُحذف أي شيء غير موجود في الملف.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input ref={inputRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
          <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={busy !== null}>
            {busy === "preview" ? <LoaderCircle className="size-4 animate-spin" /> : <FileUp className="size-4" />}
            اختيار ملف النسخة (.json)
          </Button>
          {file && <span className="text-sm font-semibold" dir="ltr">{file.name}</span>}
        </div>

        {plan && file && (
          <div className="mt-4 space-y-4 rounded-2xl border border-line bg-soft p-4">
            <p className="text-sm">
              نسخة بتاريخ <span className="font-bold tabular-nums">{new Date(plan.exported_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
              {plan.settings && <span className="text-muted"> · تتضمن إعدادات المتجر</span>}
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted">
                  <th className="py-1.5 text-start font-semibold">الجدول</th>
                  <th className="py-1.5 text-end font-semibold">في الملف</th>
                  <th className="py-1.5 text-end font-semibold">تحديث</th>
                  <th className="py-1.5 text-end font-semibold">إضافة</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {rows.map(([label, t]) => (
                  <tr key={label} className="border-t border-line">
                    <td className="py-1.5 font-bold">{label}</td>
                    <td className="py-1.5 text-end">{t.total}</td>
                    <td className="py-1.5 text-end">{t.update}</td>
                    <td className="py-1.5 text-end">{t.insert}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Toggle
              checked={includeOrders}
              onChange={(v) => {
                setIncludeOrders(v);
                preview(file.data, v);
              }}
              label="استعادة الطلبات أيضاً (تتضمن بيانات العملاء)"
              disabled={busy !== null}
            />

            {plan.conflicts.length > 0 ? (
              <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                <p className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="size-4" />
                  لا يمكن الاستعادة قبل حل هذه التعارضات:
                </p>
                <ul className="mt-1.5 list-disc space-y-0.5 ps-5">
                  {plan.conflicts.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                <label className="flex items-start gap-2 text-sm font-semibold">
                  <input type="checkbox" className="mt-0.5 size-4 accent-[#C59B5F]" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />
                  أفهم أن العناصر الموجودة ستُستبدل بنسختها في هذا الملف.
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="gold" onClick={restore} disabled={!understood || busy !== null}>
                    {busy === "restore" ? <LoaderCircle className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                    تأكيد الاستعادة
                  </Button>
                  <Badge tone="soft">
                    {plan.tables.categories.total + plan.tables.products.total + (plan.include_orders ? plan.tables.orders.total : 0)} عنصر
                  </Badge>
                </div>
              </>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
