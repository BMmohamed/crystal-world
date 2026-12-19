import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Archive, Gem, MessageSquareText } from "lucide-react";
import type { Locale, StoreSettings } from "@/types/store";
import { getDictionary, pickLocale } from "@/i18n";
import { whatsappUrl } from "@/lib/utils";

/* Server components for the static homepage blocks. */

// Layers use explicit non-negative z-indexes: with negative ones, the section's own
// bg-ink (the fallback while the photo loads) painted over the photo and overlay.
export function Hero({ settings, locale }: { settings: StoreSettings; locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <section className="relative isolate aspect-square overflow-hidden rounded-3xl bg-ink sm:aspect-[16/10] lg:aspect-[21/9]">
      {settings.hero_image_url && (
        <Image
          src={settings.hero_image_url}
          alt=""
          fill
          priority
          sizes="(min-width: 1280px) 1248px, 100vw"
          className="z-0 object-cover"
        />
      )}
      <div className="absolute inset-0 z-0 bg-gradient-to-t from-ink via-ink/75 via-45% to-transparent to-75% lg:ltr:bg-gradient-to-r lg:rtl:bg-gradient-to-l lg:from-ink lg:via-ink/60 lg:to-transparent" />
      <div className="relative z-10 flex h-full flex-col justify-end gap-4 p-6 sm:p-10 lg:max-w-xl lg:justify-center lg:p-14">
        <p className="text-sm font-semibold text-gold">{pickLocale(settings.hero_badge_ar, settings.hero_badge_en, locale)}</p>
        <h1 className="whitespace-pre-line text-[34px] font-extrabold leading-[1.2] text-white sm:text-5xl lg:text-[56px]">
          {pickLocale(settings.hero_title_ar, settings.hero_title_en, locale)}
        </h1>
        <Link
          href="#catalog"
          className="mt-2 inline-flex h-[52px] w-fit items-center gap-3 rounded-full bg-surface px-7 text-base font-bold text-ink transition-colors hover:bg-soft"
        >
          {t.hero.cta}
          <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={2.2} />
        </Link>
      </div>
    </section>
  );
}

export function PackagingFeature({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <section
      id="packaging"
      className="scroll-mt-24 grid gap-5 rounded-3xl border border-line bg-surface p-3 sm:p-4 md:grid-cols-2 md:items-center md:gap-10"
    >
      <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-soft">
        <Image src="/mock/packaging.webp" alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className="px-2 pb-3 md:px-0 md:pe-6">
        <p className="text-sm font-semibold text-gold">{t.packaging.eyebrow}</p>
        <h2 className="mt-1.5 text-2xl font-extrabold sm:text-3xl">{t.packaging.title}</h2>
        <p className="mt-3 leading-relaxed text-muted">{t.packaging.body}</p>
      </div>
    </section>
  );
}

export function TrustStrip({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const items = [
    { icon: Archive, label: t.trust.packaging },
    { icon: Gem, label: t.trust.original },
    { icon: MessageSquareText, label: t.trust.whatsapp },
  ];
  return (
    <ul className="grid grid-cols-3 rounded-2xl bg-soft py-4">
      {items.map(({ icon: Icon, label }) => (
        <li key={label} className="flex flex-col items-center gap-2 border-line px-2 text-center [&:not(:first-child)]:border-s">
          <Icon className="size-[22px] text-ink" strokeWidth={1.6} />
          <span className="text-[13px] font-semibold leading-tight sm:text-sm">{label}</span>
        </li>
      ))}
    </ul>
  );
}

export function WhatsAppInquiry({ settings, locale }: { settings: StoreSettings; locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <section className="rounded-3xl border border-line bg-soft p-6 sm:p-10 md:flex md:items-center md:justify-between md:gap-10">
      <div>
        <h2 className="text-2xl font-extrabold sm:text-3xl">{t.inquiry.title}</h2>
        <p className="mt-3 max-w-lg leading-relaxed text-muted">{t.inquiry.body}</p>
      </div>
      <a
        href={whatsappUrl(settings.whatsapp_number, t.inquiry.message)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 flex h-14 shrink-0 items-center justify-center gap-2.5 rounded-full bg-ink px-8 text-base font-bold text-white transition-colors hover:bg-ink/90 md:mt-0 md:min-w-72"
      >
        <MessageSquareText className="size-5" strokeWidth={1.8} />
        {t.inquiry.cta}
      </a>
    </section>
  );
}
