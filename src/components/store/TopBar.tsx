"use client";

import { useI18n } from "@/i18n/LocaleProvider";
import { CurrencySwitcher, LanguageSwitcher } from "./PreferenceSwitchers";

export function TopBar({ announcementAr, announcementEn }: { announcementAr: string; announcementEn?: string | null }) {
  const { pick } = useI18n();
  return (
    <div className="bg-ink text-white">
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-3 px-4 text-[13px]">
        <p className="truncate font-medium">{pick(announcementAr, announcementEn)}</p>
        <div className="flex shrink-0 items-center gap-3 text-xs">
          <CurrencySwitcher />
          <span aria-hidden className="h-3.5 w-px bg-white/20" />
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  );
}
