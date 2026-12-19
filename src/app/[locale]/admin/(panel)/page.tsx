import Link from "next/link";
import { AlertTriangle, Languages, PackageX, Receipt } from "lucide-react";
import { adminStats } from "@/lib/admin-data";
import { CleanupTool } from "@/components/admin/AdminShell";
import { formatUsd } from "@/lib/currency";
import { translationEnabled } from "@/lib/translate";

export default async function AdminDashboard() {
  const s = await adminStats(7);
  const kpis = [
    { label: "طلبات قيد المراجعة", value: s.pendingOrders, href: "/admin/orders", icon: Receipt, hot: s.pendingOrders > 0 },
    { label: "طلبات اليوم", value: s.ordersToday, href: "/admin/orders" },
    { label: "مبيعات 30 يوماً", value: formatUsd(s.revenue30dUsd), href: "/admin/orders" },
    { label: "المنتجات", value: s.products, href: "/admin/products" },
    { label: "غير متوفر", value: s.outOfStock, href: "/admin/products", icon: PackageX },
    { label: "بدون ترجمة", value: s.untranslated, href: "/admin/products", icon: Languages },
  ];
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">نظرة عامة</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className={`rounded-2xl border p-4 transition-colors hover:border-gold ${k.hot ? "border-gold bg-gold/10" : "border-line bg-surface"}`}>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
              {k.icon && <k.icon className="size-3.5" />}
              {k.label}
            </p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{k.value}</p>
          </Link>
        ))}
      </div>
      <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="mb-1 flex items-center gap-2 text-lg font-extrabold">
          <AlertTriangle className="size-5 text-gold" />
          تنظيف الطلبات المعلّقة
        </h2>
        <p className="mb-3 text-sm text-muted">طلبات لم تُؤكَّد عبر واتساب بعد مدة طويلة. الإلغاء لا يحذف السجل.</p>
        <CleanupTool stale={s.stalePending} />
      </section>
      {!translationEnabled() && (
        <p className="rounded-2xl bg-soft p-4 text-sm text-muted">
          الترجمة الآلية غير مفعّلة. أضف <code dir="ltr">GEMINI_API_KEY</code> إلى متغيرات البيئة لتفعيل الترجمة بنقرة واحدة والترجمة الجماعية.
        </p>
      )}
    </div>
  );
}

export const dynamic = "force-dynamic";
