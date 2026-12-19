"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { DatabaseBackup, FolderTree, LayoutDashboard, LogOut, Package, Receipt, Settings, Store, Trash2 } from "lucide-react";
import type { AdminMode } from "@/lib/admin-auth";
import { supabaseBrowser, supabaseEnabledInBrowser } from "@/lib/supabase-browser";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import { Button, api } from "./ui";

const NAV = [
  { href: "/admin", label: "الرئيسية", icon: LayoutDashboard },
  { href: "/admin/orders", label: "الطلبات", icon: Receipt },
  { href: "/admin/products", label: "المنتجات", icon: Package },
  { href: "/admin/categories", label: "الأقسام", icon: FolderTree },
  { href: "/admin/settings", label: "الإعدادات", icon: Settings },
  { href: "/admin/backup", label: "النسخ الاحتياطي", icon: DatabaseBackup },
];

export function AdminShell({ mode, email, children }: { mode: AdminMode; email: string | null; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  async function logout() {
    if (supabaseEnabledInBrowser) await supabaseBrowser().auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-ivory md:ps-64">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 flex-col border-e border-line bg-ink text-white md:flex">
        <div className="border-b border-white/10 px-5 py-5">
          <p className="text-lg font-extrabold">عالم الكريستال</p>
          <p className="text-xs text-white/60">لوحة التحكم</p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold", active(href) ? "bg-gold text-ink" : "text-white/80 hover:bg-white/10")}>
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="space-y-2 border-t border-white/10 p-3 text-sm">
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-white/80 hover:bg-white/10"><Store className="size-4" />عرض المتجر</Link>
          <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-white/80 hover:bg-white/10"><LogOut className="size-4" />تسجيل الخروج</button>
          {email && <p className="truncate px-3 text-xs text-white/40" dir="ltr">{email}</p>}
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line bg-ink text-white md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <p className="font-extrabold">لوحة التحكم</p>
          <button type="button" onClick={logout} aria-label="تسجيل الخروج"><LogOut className="size-5" /></button>
        </div>
        <nav className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-2">
          {NAV.map(({ href, label }) => (
            <Link key={href} href={href} className={cn("whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold", active(href) ? "bg-gold text-ink" : "bg-white/10")}>{label}</Link>
          ))}
        </nav>
      </header>

      {mode === "demo" && (
        <div className="bg-gold/20 px-4 py-2 text-center text-xs font-semibold text-[#6b4f25]">
          وضع تجريبي: لا توجد مفاتيح Supabase، التعديلات تُحفظ في ذاكرة الخادم فقط وتضيع عند إعادة التشغيل.
        </div>
      )}
      <main className="mx-auto max-w-5xl p-4 sm:p-6">{children}</main>
    </div>
  );
}

export function CleanupTool({ stale }: { stale: number }) {
  const toast = useToast();
  const router = useRouter();
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  async function run() {
    if (!window.confirm(`إلغاء كل الطلبات قيد المراجعة الأقدم من ${days} أيام؟`)) return;
    setBusy(true);
    try {
      const { cancelled } = await api<{ cancelled: number }>("/api/admin/cleanup", { method: "POST", json: { days } });
      toast(`تم إلغاء ${cancelled} طلب`);
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm">إلغاء الطلبات المعلّقة الأقدم من</span>
      <input type="number" min={1} max={90} value={days} onChange={(e) => setDays(Number(e.target.value) || 7)} className="h-10 w-20 rounded-xl border border-line bg-surface px-3 text-sm" aria-label="عدد الأيام" />
      <span className="text-sm">يوم</span>
      <Button variant="danger" onClick={run} disabled={busy}>
        <Trash2 className="size-4" />
        تنظيف {stale > 0 ? `(${stale} بعمر 7+ أيام)` : ""}
      </Button>
    </div>
  );
}
