"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Check, CircleCheck, Info, LoaderCircle, MessageSquareText, Pencil, Plus, Trash2, XCircle } from "lucide-react";
import type { Order, OrderStatus } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { QtyStepper } from "@/components/product/OptionPickers";
import { GOVERNORATES } from "@/lib/governorates";
import { formatSyp, formatUsd, usdToSyp } from "@/lib/currency";
import { rememberOrder, tokenFor } from "@/lib/recent-orders";
import { cn } from "@/lib/utils";
import { AddProductSheet, type PickedLine } from "./AddProductSheet";

const STEPS: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];
const inputCls =
  "h-12 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] outline-none transition-colors focus:border-gold";

/** One editable line. Prices here are display estimates only; the server re-prices on save. */
type DraftLine = {
  key: string;
  product_id: string;
  color_name_ar: string | null;
  color_name_en: string | null;
  variant_label_ar: string | null;
  variant_label_en: string | null;
  name_ar: string;
  name_en: string | null;
  image: string | null;
  sku: string | null;
  unit_price_usd: number;
  quantity: number;
  removed: boolean;
  isNew: boolean;
};

type Draft = {
  customer_name: string;
  governorate: string;
  address: string;
  notes: string;
  lines: DraftLine[];
};

/** Which notice is shown after an action, with its WhatsApp link. */
type Notice = { kind: "saved" | "cancelled" | "locked"; url: string } | null;

const keyOf = (l: { product_id: string; color_name_ar: string | null; variant_label_ar: string | null }) =>
  `${l.product_id}|${l.color_name_ar ?? ""}|${l.variant_label_ar ?? ""}`;

export function OrderView({ code }: { code: string }) {
  const { t, pick, locale } = useI18n();
  const toast = useToast();
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "notfound" | "notoken">("loading");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    const fromQuery = searchParams.get("token");
    const tk = fromQuery || tokenFor(code);
    if (!tk) {
      setState("notoken");
      return;
    }
    setToken(tk);
    fetch("/api/orders/get", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoice_code: code, edit_token: tk }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        setOrder(data.order);
        setState("ready");
        if (fromQuery) rememberOrder({ invoice_code: code, edit_token: tk, created_at: data.order.created_at });
      })
      .catch(() => setState("notfound"));
  }, [code, searchParams]);

  const startEdit = useCallback(() => {
    if (!order) return;
    setDraft({
      customer_name: order.customer_name,
      governorate: order.governorate,
      address: order.address,
      notes: order.notes ?? "",
      lines: order.items.map((it) => ({
        key: keyOf(it),
        product_id: it.product_id,
        color_name_ar: it.color_name_ar,
        color_name_en: it.color_name_en ?? null,
        variant_label_ar: it.variant_label_ar,
        variant_label_en: it.variant_label_en ?? null,
        name_ar: it.name_ar,
        name_en: it.name_en ?? null,
        image: it.image ?? null,
        sku: it.sku ?? null,
        unit_price_usd: it.unit_price_usd,
        quantity: it.quantity,
        removed: false,
        isNew: false,
      })),
    });
    setError(null);
    setNotice(null);
    setEditing(true);
  }, [order]);

  function addPicked({ product, color, variant, quantity }: PickedLine) {
    if (!draft) return;
    const line: DraftLine = {
      key: keyOf({ product_id: product.id, color_name_ar: color?.name_ar ?? null, variant_label_ar: variant?.label_ar ?? null }),
      product_id: product.id,
      color_name_ar: color?.name_ar ?? null,
      color_name_en: color?.name_en ?? null,
      variant_label_ar: variant?.label_ar ?? null,
      variant_label_en: variant?.label_en ?? null,
      name_ar: product.name_ar,
      name_en: product.name_en ?? null,
      image: product.image,
      sku: product.sku ?? null,
      unit_price_usd: variant?.price_usd ?? product.base_price_usd,
      quantity,
      removed: false,
      isNew: true,
    };
    const existing = draft.lines.find((l) => l.key === line.key);
    // Same product + options already in the order: bump its quantity instead of a duplicate line.
    const lines = existing
      ? draft.lines.map((l) => (l.key === line.key ? { ...l, removed: false, quantity: Math.min(99, (l.removed ? 0 : l.quantity) + quantity) } : l))
      : [...draft.lines, line];
    setDraft({ ...draft, lines });
    toast(t.order.addedToOrder);
  }

  /** The order is no longer pending: show its real status and a direct contact link. */
  function handleLocked(data: { order?: Order | null; whatsapp_url?: string } | null) {
    if (data?.order) setOrder(data.order);
    setEditing(false);
    setConfirmCancel(false);
    setError(null);
    setNotice(data?.whatsapp_url ? { kind: "locked", url: data.whatsapp_url } : null);
  }

  async function save() {
    if (!order || !draft || !token) return;
    const items = draft.lines
      .filter((l) => !l.removed)
      .map((l) => ({ product_id: l.product_id, color_name_ar: l.color_name_ar, variant_label_ar: l.variant_label_ar, quantity: l.quantity }));
    if (items.length === 0) return;
    setSaving(true);
    setError(null);
    // Popup blockers (iOS Safari) block window.open after an await — open first, navigate on success.
    const popup = window.open("", "_blank");
    try {
      const res = await fetch("/api/orders/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice_code: order.invoice_code,
          edit_token: token,
          customer_name: draft.customer_name,
          governorate: draft.governorate,
          address: draft.address,
          notes: draft.notes || null,
          items,
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.error === "locked") {
        popup?.close();
        handleLocked(data);
        return;
      }
      if (!res.ok) throw new Error(data?.error === "out_of_stock" && data.detail ? `${data.detail} — ${t.productPage.unavailable}` : t.checkout.errors.generic);
      setOrder(data.order);
      setEditing(false);
      setNotice({ kind: "saved", url: data.whatsapp_url });
      if (popup) popup.location.href = data.whatsapp_url;
      toast(t.order.updated);
    } catch (e) {
      popup?.close();
      setError(e instanceof Error ? e.message : t.checkout.errors.generic);
    } finally {
      setSaving(false);
    }
  }

  async function cancel() {
    if (!order || !token) return;
    setSaving(true);
    try {
      const res = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice_code: order.invoice_code, edit_token: token }),
      });
      const data = await res.json().catch(() => null);
      if (data?.error === "locked") {
        handleLocked(data);
        return;
      }
      if (!res.ok) throw new Error(t.checkout.errors.generic);
      setOrder(data.order);
      setConfirmCancel(false);
      setEditing(false);
      setNotice({ kind: "cancelled", url: data.whatsapp_url });
      toast(t.order.cancelled);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.checkout.errors.generic);
      setConfirmCancel(false);
    } finally {
      setSaving(false);
    }
  }

  if (state === "loading") {
    return (
      <div className="grid min-h-[50vh] place-items-center text-muted">
        <LoaderCircle className="size-7 animate-spin" />
      </div>
    );
  }
  if (state !== "ready" || !order) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
        <XCircle className="size-12 text-muted" />
        <p className="mt-4 font-bold">{state === "notoken" ? t.order.tokenMissing : t.order.notFound}</p>
        <Link href="/" className="mt-6 rounded-full bg-ink px-6 py-3 text-sm font-bold text-white">
          {t.order.backHome}
        </Link>
      </div>
    );
  }

  const pending = order.status === "pending";
  const cancelled = order.status === "cancelled";
  const stepIndex = STEPS.indexOf(order.status);
  const govLabel = (ar: string) => (locale === "en" ? GOVERNORATES.find((g) => g.ar === ar)?.en ?? ar : ar);
  const money = (usd: number, syp: number) => (order.display_currency === "SYP" ? formatSyp(syp, locale) : formatUsd(usd));
  const isEditing = editing && draft !== null;
  const liveLines = isEditing ? draft.lines.filter((l) => !l.removed) : [];
  const draftTotal = isEditing ? Math.round(liveLines.reduce((s, l) => s + l.unit_price_usd * l.quantity, 0) * 100) / 100 : order.total_usd;
  const shownSyp = isEditing ? usdToSyp(draftTotal, order.exchange_rate_snapshot) : order.total_syp;
  const remaining = isEditing ? liveLines.length : order.items.length;

  const rows = isEditing
    ? draft.lines
    : order.items.map((it) => ({ ...it, key: keyOf(it), removed: false, isNew: false }));

  function setLine(key: string, patch: Partial<DraftLine> | null) {
    if (!draft) return;
    setDraft({
      ...draft,
      lines: patch === null ? draft.lines.filter((l) => l.key !== key) : draft.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)),
    });
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pt-6 pb-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{t.order.invoice}</p>
          <h1 className="text-3xl font-extrabold tabular-nums" dir="ltr">
            {order.invoice_code}
          </h1>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {t.order.createdAt}: {new Date(order.created_at).toLocaleString(locale === "ar" ? "ar-SY" : "en-GB", { dateStyle: "medium", timeStyle: "short", numberingSystem: "latn" })}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-bold",
            cancelled ? "bg-red-50 text-red-700" : pending ? "bg-soft text-ink" : "bg-ink text-white",
          )}
        >
          {t.order.status[order.status]}
        </span>
      </div>

      {notice && <NoticeBanner notice={notice} status={order.status} />}

      {!cancelled && (
        <ol className="grid grid-cols-4 gap-2 rounded-3xl border border-line bg-surface p-4">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-col items-center gap-2 text-center">
              <span
                className={cn(
                  "grid size-9 place-items-center rounded-full border-2 text-sm font-bold",
                  i <= stepIndex ? "border-gold bg-gold text-ink" : "border-line bg-surface text-muted",
                )}
              >
                {i < stepIndex ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className={cn("text-xs leading-tight", i <= stepIndex ? "font-bold" : "text-muted")}>{t.order.status[s]}</span>
            </li>
          ))}
        </ol>
      )}

      <section className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="mb-3 text-lg font-extrabold">{t.order.items}</h2>
        <ul className="space-y-2.5">
          {rows.map((it) => (
            <li key={it.key} className={cn("flex items-center gap-3 rounded-2xl border bg-soft p-2.5", it.isNew ? "border-gold" : "border-line", it.removed && "opacity-40")}>
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface">
                {it.image && <Image src={it.image} alt="" fill sizes="56px" className="object-cover" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5">
                  <span className="line-clamp-1 font-bold">{pick(it.name_ar, it.name_en)}</span>
                  {it.isNew && <span className="shrink-0 rounded-full bg-gold/20 px-2 py-0.5 text-[11px] font-bold text-[#7a5a2b]">{t.order.newItem}</span>}
                </p>
                <p className="text-[13px] text-muted">
                  {[pick(it.color_name_ar, it.color_name_en), pick(it.variant_label_ar, it.variant_label_en), it.sku].filter(Boolean).join(" · ")}
                </p>
                <p className="text-[13px] font-semibold tabular-nums">
                  {formatUsd(it.unit_price_usd)} × {it.quantity}
                </p>
              </div>
              {isEditing ? (
                <div className="flex flex-col items-center gap-1">
                  {!it.removed && (
                    <QtyStepper
                      size="sm"
                      value={it.quantity}
                      onChange={(n) => setLine(it.key, { quantity: Math.max(1, Math.min(99, n)) })}
                      labels={t.cart}
                    />
                  )}
                  <button
                    type="button"
                    disabled={!it.removed && remaining <= 1}
                    // A newly added line is dropped outright; an original one is toggled so it can be restored.
                    onClick={() => setLine(it.key, it.isNew ? null : { removed: !it.removed })}
                    className="flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-red-700 disabled:opacity-30"
                  >
                    <Trash2 className="size-3" />
                    {it.removed ? t.order.cancelEdit : t.cart.remove}
                  </button>
                </div>
              ) : (
                <span className="font-bold tabular-nums">{formatUsd("line_total_usd" in it ? it.line_total_usd : it.unit_price_usd * it.quantity)}</span>
              )}
            </li>
          ))}
        </ul>
        {isEditing && (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-gold bg-surface font-bold text-ink transition-colors hover:bg-soft"
          >
            <Plus className="size-4 text-gold" strokeWidth={2.4} />
            {t.order.addProduct}
          </button>
        )}
        <div className="mt-4 space-y-1 border-t border-line pt-4">
          <div className="flex items-center justify-between">
            <span className="text-muted">{t.cart.total}</span>
            <span className="text-2xl font-extrabold tabular-nums">{money(draftTotal, shownSyp)}</span>
          </div>
          <p className="text-end text-xs text-muted tabular-nums">
            {order.display_currency === "SYP" ? formatUsd(draftTotal) : formatSyp(shownSyp, locale)} · {t.order.rate}: 1$ ={" "}
            {order.exchange_rate_snapshot.toLocaleString("en-US")} {locale === "ar" ? "ل.س" : "SYP"}
          </p>
          {isEditing && <p className="text-end text-xs text-muted">{t.order.priceNote}</p>}
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="mb-3 text-lg font-extrabold">{t.order.delivery}</h2>
        {isEditing ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[13px] font-semibold">
                {t.checkout.name}
                <input className={cn(inputCls, "mt-1.5")} value={draft.customer_name} onChange={(e) => setDraft({ ...draft, customer_name: e.target.value })} />
              </label>
              <label className="block text-[13px] font-semibold">
                {t.checkout.governorate}
                <select className={cn(inputCls, "mt-1.5 appearance-none")} value={draft.governorate} onChange={(e) => setDraft({ ...draft, governorate: e.target.value })}>
                  {GOVERNORATES.map((g) => (
                    <option key={g.ar} value={g.ar}>
                      {locale === "en" ? g.en : g.ar}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block text-[13px] font-semibold">
              {t.checkout.address}
              <input className={cn(inputCls, "mt-1.5")} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} />
            </label>
            <label className="block text-[13px] font-semibold">
              {t.checkout.notes}
              <textarea rows={2} className={cn(inputCls, "mt-1.5 h-auto resize-none py-3")} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            </label>
          </div>
        ) : (
          <dl className="divide-y divide-line">
            {[
              [t.checkout.name, order.customer_name],
              [t.checkout.governorate, govLabel(order.governorate)],
              [t.checkout.address, order.address_masked ? null : order.address],
              ...(order.notes ? [[t.checkout.notes, order.notes]] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">{k}</dt>
                <dd className={cn("text-end", v === null ? "text-sm text-muted" : "font-semibold")}>{v ?? t.order.addressHidden}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}

      {pending ? (
        isEditing ? (
          <div className="flex gap-3">
            <button type="button" onClick={save} disabled={saving} className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-ink font-bold text-white disabled:opacity-60">
              {saving && <LoaderCircle className="size-4 animate-spin" />}
              {saving ? t.order.saving : t.order.save}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="h-[52px] rounded-full border border-line bg-surface px-6 font-bold">
              {t.order.cancelEdit}
            </button>
          </div>
        ) : (
          <div className="flex gap-3">
            <button type="button" onClick={startEdit} className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-ink font-bold text-white">
              <Pencil className="size-4" />
              {t.order.edit}
            </button>
            <button type="button" onClick={() => setConfirmCancel(true)} className="h-[52px] rounded-full border border-red-200 bg-surface px-6 font-bold text-red-700">
              {t.order.cancelOrder}
            </button>
          </div>
        )
      ) : (
        !cancelled && notice?.kind !== "locked" && <p className="rounded-2xl bg-soft px-4 py-3 text-center text-sm font-semibold text-muted">{t.order.locked}</p>
      )}

      <AddProductSheet open={picking} onClose={() => setPicking(false)} onAdd={addPicked} />

      <Sheet open={confirmCancel} onClose={() => setConfirmCancel(false)} title={t.order.cancelConfirmTitle} desktop="dialog">
        <div className="space-y-5 p-5">
          <p className="text-muted">{t.order.cancelConfirmBody}</p>
          <div className="flex gap-3">
            <button type="button" onClick={cancel} disabled={saving} className="h-12 flex-1 rounded-full bg-red-700 font-bold text-white disabled:opacity-60">
              {t.order.cancelYes}
            </button>
            <button type="button" onClick={() => setConfirmCancel(false)} className="h-12 flex-1 rounded-full border border-line bg-surface font-bold">
              {t.order.cancelNo}
            </button>
          </div>
        </div>
      </Sheet>
    </main>
  );
}

function NoticeBanner({ notice, status }: { notice: NonNullable<Notice>; status: OrderStatus }) {
  const { t } = useI18n();
  const copy = {
    saved: { icon: CircleCheck, title: t.order.savedTitle, body: t.order.savedBody, cta: t.order.sendUpdated, gold: true },
    cancelled: { icon: XCircle, title: t.order.cancelled, body: t.order.cancelledBody, cta: t.order.notifyCancel, gold: true },
    locked: { icon: Info, title: t.order.status[status], body: t.order.lockedDuringEdit, cta: t.order.contactStore, gold: false },
  }[notice.kind];
  const Icon = copy.icon;
  return (
    <section role="status" className="rounded-3xl border-2 border-gold bg-surface p-4 sm:p-5">
      <p className="flex items-center gap-2 text-lg font-extrabold">
        <Icon className="size-5 text-gold" />
        {copy.title}
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{copy.body}</p>
      <a
        href={notice.url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "mt-4 flex h-[52px] items-center justify-center gap-2 rounded-full font-bold transition-colors",
          copy.gold ? "bg-gold text-ink hover:bg-gold-hover" : "bg-ink text-white hover:bg-ink/90",
        )}
      >
        <MessageSquareText className="size-5" />
        {copy.cta}
      </a>
    </section>
  );
}
