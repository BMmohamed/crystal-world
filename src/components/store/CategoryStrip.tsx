"use client";

import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/types/store";
import { useI18n } from "@/i18n/LocaleProvider";
import { useCatalogParams } from "@/hooks/useCatalogParams";
import { cn } from "@/lib/utils";

export function CategoryStrip({ categories, allImage }: { categories: Category[]; allImage: string | null }) {
  const { t, pick } = useI18n();
  const { searchParams, hrefWith } = useCatalogParams();
  const active = searchParams.get("cat");

  const items = [
    { key: "all", slug: null as string | null, label: t.categories.all, image: allImage },
    ...categories.map((c) => ({ key: c.id, slug: c.slug, label: pick(c.name_ar, c.name_en), image: c.image_url })),
  ];

  return (
    <nav id="categories" aria-label={t.categories.title} className="scroll-mt-24">
      <ul className="scrollbar-none -mx-4 flex snap-x gap-3.5 overflow-x-auto px-4 pb-1 sm:gap-5 lg:justify-center">
        {items.map((item) => {
          const isActive = item.slug === null ? !active : active === item.slug;
          return (
            <li key={item.key} className="snap-start">
              <Link
                href={`${hrefWith({ cat: item.slug })}#catalog`}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className="group flex w-[72px] flex-col items-center gap-2 sm:w-[88px]"
              >
                <span
                  className={cn(
                    "relative block size-[68px] overflow-hidden rounded-2xl border-2 p-[3px] transition-colors sm:size-[84px]",
                    isActive ? "border-gold" : "border-transparent",
                  )}
                >
                  <span className="relative block size-full overflow-hidden rounded-[13px] bg-soft">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="88px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </span>
                </span>
                <span
                  className={cn(
                    "line-clamp-1 text-center text-[13px]",
                    isActive ? "font-bold text-ink" : "font-medium text-muted group-hover:text-ink",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
