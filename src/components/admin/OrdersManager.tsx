"use client";

import { useCallback, useEffect, useState } from "react";
import { FileCheck2, LoaderCircle, Search } from "lucide-react";
import type { Order, OrderStatus } from "@/types/store";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { buildInvoiceText } from "@/lib/whatsapp";
import { formatSyp, formatUsd } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { Badge, Button, api, inputCls } from "./ui";

const STATUS: Record<OrderStatus, { label: string; tone: "soft" | "dark" | "gold" | "red" | "green" }> = {
  pending: { label: "قيد المراجعة", tone: "gold" },
  confirmed: { label: "مؤكد", tone: "dark" },
  shipped: { label: "تم الشحن", tone: "soft" },
  delivered: { label: "تم التسليم", tone: "green" },
  cancelled: { label: "ملغى", tone: "red" },
};
const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { pending: "confirmed", confirmed: "shipped", shipped: "delivered" };

interface ListResponse {
  items: Order[];
  total: number;
  page: number;
  pageSize: number;
}

const fmtDate = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" });

export function OrdersManager() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [compare, setCompare] = useState<Order | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);
  useEffect(() => setPage(1), [debounced, status]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page) });
    if (debounced) params.set("q", debounced);
    if (status) params.set("status", status);
    try {
      setData(await api<ListResponse>(`/api/admin/orders?${params}`));
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ");
    } finally {
      setLoading(false);
    }
  }, [page, debounced, status, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function setOrderStatus(o: Order, s: OrderStatus) {
    try {
      await api(`/api/admin/orders/${o.id}`, { method: "PATCH", json: { status: s } });
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === o.id ? { ...x, status: s } : x)) } : d));
      toast(`${o.invoice_code}: ${STATUS[s].label}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ");
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">
        الطلبات {data && <span className="text-base font-semibold text-muted tabular-nums">({data.total})</span>}
      </h1>
      <div className="grid gap-2 sm:grid-cols-[1fr_200px]">
        <label className="relative">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" />
          <input className={cn(inputCls, "ps-9")} placeholder="ابحث برقم الفاتورة CRY-XXXX أو اسم الزبون…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | "")} aria-label="الحالة">
          <option value="">كل الحالات</option>
          {(Object.keys(STATUS) as OrderStatus[]).map((s) => (
            <option key={s} value={s}>{STATUS[s].label}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2.5">
        {data?.items.map((o) => (
          <article key={o.id} className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2">
                  <span className="text-lg font-extrabold tabular-nums" dir="ltr">{o.invoice_code}</span>
                  <Badge tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Badge>
                  {o.customer_edited_at && <Badge tone="gold">معدّل من العميل</Badge>}
                </p>
                <p className="text-sm text-muted">
                  {o.customer_name} · {o.governorate} · {fmtDate(o.created_at)}
                </p>
                {o.customer_edited_at && (
                  // Customer edits re-price on the server: check this version before confirming.
                  <p className="mt-0.5 text-xs font-semibold text-[#7a5a2b]">آخر تعديل من العميل: {fmtDate(o.customer_edited_at)}</p>
                )}
              </div>
              <div className="text-end">
                <p className="font-extrabold tabular-nums">{formatUsd(o.total_usd)}</p>
                <p className="text-xs text-muted tabular-nums">{formatSyp(o.total_syp, "ar")}</p>
              </div>
            </div>
            <p className="mt-2 line-clamp-1 text-sm">{o.items.map((i) => `${i.quantity}× ${i.name_ar}`).join("، ")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setCompare(o)}>
                <FileCheck2 className="size-4" />
                مطابقة فاتورة واتساب
              </Button>
              {NEXT[o.status] && (
                <Button variant="primary" onClick={() => setOrderStatus(o, NEXT[o.status]!)}>
                  ← {STATUS[NEXT[o.status]!].label}
                </Button>
              )}
              {o.status !== "cancelled" && o.status !== "delivered" && (
                <Button variant="danger" onClick={() => window.confirm(`إلغاء ${o.invoice_code}؟`) && setOrderStatus(o, "cancelled")}>إلغاء</Button>
              )}
              <select
                aria-label="تغيير الحالة"
                value={o.status}
                onChange={(e) => setOrderStatus(o, e.target.value as OrderStatus)}
                className="h-10 rounded-full border border-line bg-surface px-3 text-sm"
              >
                {(Object.keys(STATUS) as OrderStatus[]).map((s) => (
                  <option key={s} value={s}>{STATUS[s].label}</option>
                ))}
              </select>
            </div>
          </article>
        ))}
        {data && data.items.length === 0 && <p className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">لا توجد طلبات</p>}
        {loading && !data && <div className="grid place-items-center p-10"><LoaderCircle className="size-6 animate-spin text-muted" /></div>}
      </div>

      <div className="flex items-center justify-center gap-3 text-sm">
        <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>السابق</Button>
        <span className="tabular-nums text-muted">صفحة {page} من {pages}</span>
        <Button variant="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>التالي</Button>
      </div>

      <Sheet open={Boolean(compare)} onClose={() => setCompare(null)} title="الفاتورة الموثقة من الخادم" desktop="dialog">
        {compare && (
          <div className="space-y-3 p-5">
            <p className="text-sm text-muted">
              قارن هذه الفاتورة (الأسعار من قاعدة البيانات وسعر الصرف المثبت) مع رسالة الزبون على واتساب. أي اختلاف يعني أن الرسالة عُدّلت يدوياً.
            </p>
            <pre className="max-h-[50vh] overflow-auto whitespace-pre-wrap rounded-xl bg-soft p-4 font-[inherit] text-sm leading-relaxed" dir="rtl">
              {buildInvoiceText(compare)}
            </pre>
            <Button
              variant="outline"
              onClick={() => navigator.clipboard.writeText(buildInvoiceText(compare)).then(() => toast("تم النسخ"))}
            >
              نسخ النص
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
