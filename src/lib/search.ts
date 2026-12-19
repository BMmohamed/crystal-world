/**
 * Normalizes text for bilingual search. Must stay in sync with the
 * `normalize_search_text` SQL function that maintains `products.search_text`.
 *  - lowercases Latin text
 *  - strips Arabic diacritics (tashkeel) and tatweel
 *  - أ / إ / آ / ٱ → ا,  ة → ه,  ى → ي
 */
export function normalizeSearch(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildSearchText(parts: Array<string | null | undefined>): string {
  return normalizeSearch(parts.filter(Boolean).join(" "));
}
