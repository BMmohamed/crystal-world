"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

/**
 * Bottom sheet on mobile, end-side drawer on desktop.
 * 2px gold top border + rounded-t-3xl per the design system.
 */
export function Sheet({
  open,
  onClose,
  title,
  icon,
  children,
  footer,
  desktop = "drawer",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** "drawer" = side panel on md+, "dialog" = centered card on md+. */
  desktop?: "drawer" | "dialog";
}) {
  const { t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Callers pass a new onClose on every render (e.g. each keystroke in the checkout form). Keeping it in a ref
  // stops the effect below from re-running and stealing focus from the field being typed in.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={cn("fixed inset-0 z-[60]", !open && "pointer-events-none")} aria-hidden={!open} inert={!open}>
      <div
        onClick={onClose}
        className={cn("absolute inset-0 bg-ink/35 backdrop-blur-[6px] transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-3xl border-t-2 border-gold bg-ivory shadow-2xl transition-[translate,transform,visibility] duration-300 ease-out",
          // `invisible` (applied after the slide-out, since visibility transitions discretely) hides a closed
          // sheet regardless of its height — a short centered dialog moved by translate-y alone stayed on screen.
          open ? "visible translate-y-0" : "invisible translate-y-full",
          desktop === "drawer" &&
            "md:inset-y-0 md:end-0 md:start-auto md:max-h-none md:w-[440px] md:rounded-none md:rounded-s-3xl md:border-t-0 md:border-s-2",
          desktop === "drawer" && (open ? "md:translate-x-0" : "md:ltr:translate-x-full md:rtl:-translate-x-full md:translate-y-0"),
          desktop === "dialog" && "md:inset-x-auto md:start-1/2 md:bottom-auto md:top-1/2 md:w-[480px] md:rounded-3xl md:border-2",
          desktop === "dialog" &&
            (open
              ? "md:ltr:-translate-x-1/2 md:rtl:translate-x-1/2 md:-translate-y-1/2"
              : "md:ltr:-translate-x-1/2 md:rtl:translate-x-1/2 md:translate-y-[150%]"),
        )}
      >
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            {icon}
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-soft text-ink hover:bg-line/60"
          >
            <X className="size-5" strokeWidth={1.8} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer}
      </section>
    </div>
  );
}
