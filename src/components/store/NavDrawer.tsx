"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { readRecentOrders, type RecentOrder } from "@/lib/recent-orders";
import { ChevronLeft, X } from "lucide-react";
import type { Category, StoreSettings } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { Logo } from "@/components/ui/Logo";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { cn, whatsappUrl } from "@/lib/utils";
import { CurrencySwitcher, LanguageSwitcher } from "./PreferenceSwitchers";

export function NavDrawer({
  open,
  onClose,
  settings,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  settings: StoreSettings;
  categories: Category[];
}) {
  const { t, pick } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [orders, setOrders] = useState<RecentOrder[]>([]);

  useEffect(() => {
    if (open) setOrders(readRecentOrders());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const storeName = pick(settings.store_name_ar, settings.store_name_en);

  return (
    <div className={cn("fixed inset-0 z-50", !open && "pointer-events-none")} aria-hidden={!open} inert={!open}>
      <div
        className={cn("absolute inset-0 bg-ink/40 backdrop-blur-sm transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.nav.title}
        className={cn(
          "absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col bg-ivory shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <Logo src={settings.logo_url} alt={storeName} size={36} />
            <span className="text-lg font-bold">{storeName}</span>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="grid size-10 place-items-center rounded-full border border-line bg-soft text-ink"
          >
            <X className="size-5" strokeWidth={1.8} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5">
          <p className="mb-3 text-xs font-semibold text-muted">{t.nav.browse}</p>
          <ul className="space-y-1.5">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/?cat=${c.slug}`}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-soft"
                >
                  <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-soft">
                    {c.image_url && <Image src={c.image_url} alt="" fill sizes="44px" className="object-cover" />}
                  </span>
                  <span className="flex-1 font-semibold">{pick(c.name_ar, c.name_en)}</span>
                  <ChevronLeft className="size-4 text-muted ltr:rotate-180" />
                </Link>
              </li>
            ))}
          </ul>
          {orders.length > 0 && (
            <div className="mt-6">
              <p className="mb-3 text-xs font-semibold text-muted">{t.order.recent}</p>
              <ul className="space-y-1.5">
                {orders.slice(0, 5).map((o) => (
                  <li key={o.invoice_code}>
                    <Link
                      href={`/order/${o.invoice_code}`}
                      onClick={onClose}
                      className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 hover:bg-soft"
                    >
                      <span className="font-bold tabular-nums" dir="ltr">{o.invoice_code}</span>
                      <span className="text-xs text-muted tabular-nums">{new Date(o.created_at).toLocaleDateString("en-GB")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>

        <div className="space-y-4 border-t border-line px-4 py-5">
          <p className="text-xs font-semibold text-muted">{t.nav.preferences}</p>
          <div className="flex items-center justify-between rounded-2xl bg-soft px-4 py-2.5 text-sm">
            <span className="font-semibold">{t.topBar.language}</span>
            <LanguageSwitcher tone="light" />
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-soft px-4 py-2.5 text-sm">
            <span className="font-semibold">{t.topBar.currency}</span>
            <CurrencySwitcher tone="light" />
          </div>
          <a
            href={whatsappUrl(settings.whatsapp_number)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink font-bold text-white transition-colors hover:bg-ink/90"
          >
            <WhatsAppIcon size={18} />
            {t.nav.contactUs}
          </a>
        </div>
      </aside>
    </div>
  );
}
