"use client";

import { cn } from "@/lib/utils";

export const inputCls =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm outline-none transition-colors placeholder:text-muted/70 focus:border-gold disabled:opacity-60";

export function Field({ label, hint, children, className }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-center justify-between gap-2 text-[13px] font-semibold">
        {label}
        {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Card({ title, actions, children, className }: { title?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface p-4 sm:p-5", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-lg font-extrabold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

type BtnVariant = "primary" | "gold" | "outline" | "ghost" | "danger";
const btn: Record<BtnVariant, string> = {
  primary: "bg-ink text-white hover:bg-ink/90",
  gold: "bg-gold text-ink hover:bg-gold-hover",
  outline: "border border-line bg-surface text-ink hover:bg-soft",
  ghost: "text-ink hover:bg-soft",
  danger: "border border-red-200 bg-surface text-red-700 hover:bg-red-50",
};

export function Button({ variant = "primary", className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        btn[variant],
        className,
      )}
    />
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50", checked ? "bg-gold" : "bg-line")}
    >
      <span className={cn("absolute size-5 rounded-full bg-white shadow transition-all", checked ? "start-[22px]" : "start-0.5")} />
    </button>
  );
}

export function Badge({ tone = "soft", children }: { tone?: "soft" | "dark" | "gold" | "red" | "green"; children: React.ReactNode }) {
  const tones = {
    soft: "bg-soft text-ink",
    dark: "bg-ink text-white",
    gold: "bg-gold/20 text-[#7a5a2b]",
    red: "bg-red-50 text-red-700",
    green: "bg-emerald-50 text-emerald-700",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold", tones[tone])}>{children}</span>;
}

export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...(init?.json !== undefined ? { "Content-Type": "application/json" } : {}), ...init?.headers },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const issues = Array.isArray(data?.issues) ? `: ${data.issues.join("، ")}` : "";
    throw new Error(`${data?.error ?? res.status}${issues}`);
  }
  return data as T;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);
}
