import type { Locale } from "@/types/store";
import { ar, type Dictionary } from "./ar";
import { en } from "./en";

export type { Dictionary };
export { LOCALES, DEFAULT_LOCALE, isLocale, dirOf, pickLocale } from "./config";

const dictionaries: Record<Locale, Dictionary> = { ar, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
