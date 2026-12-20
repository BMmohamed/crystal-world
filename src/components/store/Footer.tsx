import Link from "next/link";
import type { Locale, StoreSettings } from "@/types/store";
import { getDictionary, pickLocale } from "@/i18n";
import { Logo } from "@/components/ui/Logo";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/ui/BrandIcons";
import { whatsappUrl } from "@/lib/utils";

export function Footer({ settings, locale }: { settings: StoreSettings; locale: Locale }) {
  const t = getDictionary(locale);
  const name = pickLocale(settings.store_name_ar, settings.store_name_en, locale);
  const wa = whatsappUrl(settings.whatsapp_number);
  const socials = [
    settings.instagram_url && { href: settings.instagram_url, label: "Instagram", Icon: InstagramIcon },
    settings.facebook_url && { href: settings.facebook_url, label: "Facebook", Icon: FacebookIcon },
    { href: wa, label: "WhatsApp", Icon: WhatsAppIcon },
  ].filter(Boolean) as Array<{ href: string; label: string; Icon: typeof WhatsAppIcon }>;

  return (
    <footer className="bg-ink pb-28 text-white">
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Logo src={settings.logo_url} alt={name} size={44} />
              <span className="text-2xl font-bold">{name}</span>
            </div>
            <p className="mt-3 text-white/70">{t.footer.tagline}</p>
          </div>
          <nav className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px] font-semibold">
            <Link href="/#categories" className="hover:text-gold">
              {t.footer.categories}
            </Link>
            <span aria-hidden className="size-1 rounded-full bg-white/30" />
            <Link href="/policies/shipping-returns" className="hover:text-gold">
              {t.footer.packagingPolicy}
            </Link>
            <span aria-hidden className="size-1 rounded-full bg-white/30" />
            <Link href="/policies/terms" className="hover:text-gold">
              {t.footer.terms}
            </Link>
            <span aria-hidden className="size-1 rounded-full bg-white/30" />
            <Link href="/policies/privacy" className="hover:text-gold">
              {t.footer.privacy}
            </Link>
            <span aria-hidden className="size-1 rounded-full bg-white/30" />
            <a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-gold">
              {t.footer.contact}
            </a>
          </nav>
        </div>
        <div className="mt-8 flex items-center justify-between border-t border-white/15 pt-5">
          <p className="text-sm text-white/60 tabular-nums">{t.footer.rights(new Date().getFullYear(), name)}</p>
          <ul className="flex items-center gap-4">
            {socials.map(({ href, label, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="text-white/80 transition-colors hover:text-gold"
                >
                  <Icon size={22} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
