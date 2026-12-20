"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { CheckCircle2, MessageSquareText, ShoppingBag, Trash2 } from "lucide-react";
import { z } from "zod";
import { useI18n } from "@/i18n/LocaleProvider";
import { useCurrency } from "@/components/store/CurrencyProvider";
import { Sheet } from "@/components/ui/Sheet";
import { Price } from "@/components/ui/Price";
import { QtyStepper } from "@/components/product/OptionPickers";
import { GOVERNORATES, GOVERNORATE_VALUES } from "@/lib/governorates";
import { formatSyp, formatUsd } from "@/lib/currency";
import { rememberOrder } from "@/lib/recent-orders";
import { cn } from "@/lib/utils";
import { useCart, type CartLine } from "./CartContext";

const formSchema = z.object({
  customer_name: z.string().trim().min(2).max(80),
  governorate: z.enum(GOVERNORATE_VALUES),
  address: z.string().trim().min(5).max(300),
  notes: z.string().trim().max(500).optional(),
});

type FormState = { customer_name: string; governorate: string; address: string; notes: string };
type FieldErrors = Partial<Record<keyof FormState, string>>;

interface OrderResult {
  invoice_code: string;
  edit_token: string;
  total_usd: number;
  total_syp: number;
  whatsapp_url: string;
  tracking_url: string;
}

const inputCls =
  "h-12 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] outline-none transition-colors placeholder:text-muted/70 focus:border-gold";

export function CartDrawer() {
  const { t, pick, locale } = useI18n();
  const { currency } = useCurrency();
  const cart = useCart();
  const [form, setForm] = useState<FormState>({ customer_name: "", governorate: "", address: "", notes: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<OrderResult | null>(null);

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = formSchema.safeParse(form);
    if (!parsed.success) {
      const fe: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormState;
        if (key === "customer_name") fe.customer_name = t.checkout.errors.name;
        if (key === "governorate") fe.governorate = t.checkout.errors.governorate;
        if (key === "address") fe.address = t.checkout.errors.address;
      }
      setErrors(fe);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    // Popup blockers (iOS Safari) block window.open after an await — open first, navigate later.
    const popup = window.open("", "_blank");
    try {
      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          notes: parsed.data.notes || null,
          display_currency: currency,
          locale,
          // Only identifiers and quantities — the server prices everything.
          items: cart.lines.map((l) => ({
            product_id: l.productId,
            color_name_ar: l.color?.name_ar ?? null,
            variant_label_ar: l.variant?.label_ar ?? null,
            quantity: l.quantity,
          })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.invoice_code) {
        throw new Error(data?.error === "out_of_stock" && data.detail ? `${data.detail} — ${t.productPage.unavailable}` : "order_failed");
      }
      const order = data as OrderResult;
      rememberOrder({ invoice_code: order.invoice_code, edit_token: order.edit_token, created_at: new Date().toISOString() });
      setResult(order);
      cart.clear();
      if (popup) popup.location.href = order.whatsapp_url;
    } catch (err) {
      popup?.close();
      const code = err instanceof Error ? err.message : "";
      setSubmitError(code && code !== "order_failed" ? code : t.checkout.errors.generic);
    } finally {
      setSubmitting(false);
    }
  }

  function closeAll() {
    cart.close();
    if (result) setTimeout(() => setResult(null), 300);
  }

  const lineLabel = (l: CartLine) =>
    [l.color && pick(l.color.name_ar, l.color.name_en), l.variant && pick(l.variant.label_ar, l.variant.label_en)]
      .filter(Boolean)
      .join(" · ");

  return (
    <Sheet
      open={cart.isOpen}
      onClose={closeAll}
      title={result ? t.order.confirmedTitle : t.cart.title}
      icon={<ShoppingBag className="size-5" strokeWidth={1.8} />}
    >
      {result ? (
        <div className="flex flex-col items-center px-6 py-8 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-soft text-gold">
            <CheckCircle2 className="size-8" />
          </span>
          <p className="mt-4 text-sm text-muted">{t.order.invoice}</p>
          <p className="text-3xl font-extrabold tracking-wide tabular-nums" dir="ltr">
            {result.invoice_code}
          </p>
          <p className="mt-2 font-bold tabular-nums">
            {result && (currency === "SYP" ? formatSyp(result.total_syp, locale) : formatUsd(result.total_usd))}
          </p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">{t.order.confirmedBody}</p>
          <a
            href={result.whatsapp_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gold font-bold text-ink transition-colors hover:bg-gold-hover"
          >
            <MessageSquareText className="size-5" />
            {t.order.sendWhatsapp}
          </a>
          <Link
            href={result.tracking_url.replace(/^https?:\/\/[^/]+/, "")}
            onClick={closeAll}
            className="mt-3 flex h-12 w-full items-center justify-center rounded-full border border-ink font-bold"
          >
            {t.order.track}
          </Link>
        </div>
      ) : cart.lines.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-soft text-muted">
            <ShoppingBag className="size-7" />
          </span>
          <p className="mt-4 text-lg font-bold">{t.cart.empty}</p>
          <p className="mt-1 text-sm text-muted">{t.cart.emptyHint}</p>
          <button type="button" onClick={closeAll} className="mt-6 rounded-full bg-ink px-6 py-3 text-sm font-bold text-white">
            {t.cart.continue}
          </button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <ul className="space-y-2.5 p-4">
            {cart.lines.map((l) => (
              <li key={l.key} className="flex items-center gap-3 rounded-2xl border border-line bg-soft p-2.5">
                <Link href={`/product/${l.slug}`} onClick={cart.close} className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface">
                  {l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[15px] font-bold">{pick(l.name_ar, l.name_en)}</p>
                  <p className="line-clamp-1 text-[13px] text-muted">
                    {lineLabel(l)}
                    {lineLabel(l) && " · "}
                    <Price usd={l.unitPriceUsd} />
                  </p>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <QtyStepper size="sm" value={l.quantity} onChange={(n) => cart.setQuantity(l.key, n)} labels={t.cart} />
                  <button
                    type="button"
                    onClick={() => cart.remove(l.key)}
                    className="flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-red-700"
                  >
                    <Trash2 className="size-3" />
                    {t.cart.remove}
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-3.5 border-t border-line bg-soft/60 px-4 pt-4 pb-5">
            <div className="grid grid-cols-2 gap-3">
              <Field label={t.checkout.name} error={errors.customer_name} htmlFor="co-name">
                <input id="co-name" autoComplete="name" value={form.customer_name} onChange={set("customer_name")} placeholder={t.checkout.namePlaceholder} className={cn(inputCls, errors.customer_name && "border-red-400")} />
              </Field>
              <Field label={t.checkout.governorate} error={errors.governorate} htmlFor="co-gov">
                <select id="co-gov" value={form.governorate} onChange={set("governorate")} className={cn(inputCls, "appearance-none", !form.governorate && "text-muted/70", errors.governorate && "border-red-400")}>
                  <option value="">{t.checkout.governoratePlaceholder}</option>
                  {GOVERNORATES.map((g) => (
                    <option key={g.ar} value={g.ar}>
                      {locale === "en" ? g.en : g.ar}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label={t.checkout.address} error={errors.address} htmlFor="co-addr">
              <input id="co-addr" autoComplete="street-address" value={form.address} onChange={set("address")} placeholder={t.checkout.addressPlaceholder} className={cn(inputCls, errors.address && "border-red-400")} />
            </Field>
            <Field label={t.checkout.notes} htmlFor="co-notes">
              <textarea id="co-notes" rows={2} value={form.notes} onChange={set("notes")} placeholder={t.checkout.notesPlaceholder} className={cn(inputCls, "h-auto resize-none py-3")} />
            </Field>

            <div className="flex items-center justify-between pt-1">
              <span className="text-muted">{t.cart.total}</span>
              <Price usd={cart.totalUsd} className="text-2xl font-extrabold" />
            </div>
            {submitError && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                {submitError}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gold font-bold text-ink transition-colors hover:bg-gold-hover disabled:opacity-70"
            >
              <MessageSquareText className="size-5" />
              {submitting ? t.checkout.sending : t.checkout.submit}
            </button>
            <p className="mt-3 text-center text-xs leading-6 text-muted">
              {t.checkout.agreePrefix}
              <Link href="/policies/terms" onClick={cart.close} className="font-semibold text-ink underline underline-offset-2">{t.checkout.agreeTerms}</Link>
              {t.checkout.agreeAnd}
              <Link href="/policies/shipping-returns" onClick={cart.close} className="font-semibold text-ink underline underline-offset-2">{t.checkout.agreeShipping}</Link>
            </p>
          </div>
        </form>
      )}
    </Sheet>
  );
}

function Field({ label, error, htmlFor, children }: { label: string; error?: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
}

export function FloatingCartPill() {
  const { t } = useI18n();
  const cart = useCart();
  const pathname = usePathname();
  if (!cart.hydrated || cart.count === 0) return null;
  // Product pages have a sticky purchase bar: float above it.
  const raised = pathname.startsWith("/product/");
  return (
    <button
      type="button"
      onClick={cart.open}
      aria-label={`${t.cart.view} (${cart.count})`}
      className={cn("fixed end-4 z-40 flex", raised ? "bottom-[92px] md:bottom-[100px]" : "bottom-4 md:bottom-6", " h-[52px] min-w-[33vw] items-center gap-2.5 rounded-full border border-gold/60 bg-ink ps-1.5 pe-4 text-white shadow-pill transition-transform hover:scale-[1.02] active:scale-95 sm:min-w-0 md:end-6")}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold text-sm font-extrabold text-ink tabular-nums">
        {cart.count > 99 ? "99+" : cart.count}
      </span>
      <ShoppingBag className="size-4 shrink-0 text-gold" />
      <Price usd={cart.totalUsd} className="whitespace-nowrap font-extrabold" />
    </button>
  );
}
