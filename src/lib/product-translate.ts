import type { ProductInput } from "./admin-schema";
import { translateFields, translationEnabled } from "./translate";

/** Flattens every Arabic field whose English twin is empty, translates, and merges back. */
export async function fillMissingEnglish(p: ProductInput, { overwrite = false } = {}): Promise<ProductInput> {
  if (!translationEnabled()) return p;
  const need = (en: string | null | undefined) => overwrite || !en || !en.trim();
  const fields: Record<string, string> = {};
  if (need(p.name_en)) fields.name = p.name_ar;
  if (p.subtitle_ar && need(p.subtitle_en)) fields.subtitle = p.subtitle_ar;
  if (p.description_ar && need(p.description_en)) fields.description = p.description_ar;
  p.colors.forEach((c, i) => need(c.name_en) && (fields[`color_${i}`] = c.name_ar));
  p.variants.forEach((v, i) => {
    if (need(v.label_en)) fields[`variant_${i}_label`] = v.label_ar;
    if (v.detail_ar && need(v.detail_en)) fields[`variant_${i}_detail`] = v.detail_ar;
  });
  p.specs.forEach((s, i) => {
    if (need(s.label_en)) fields[`spec_${i}_label`] = s.label_ar;
    if (need(s.value_en)) fields[`spec_${i}_value`] = s.value_ar;
  });
  const tr = await translateFields(fields);
  return {
    ...p,
    name_en: tr.name ?? p.name_en,
    subtitle_en: tr.subtitle ?? p.subtitle_en,
    description_en: tr.description ?? p.description_en,
    colors: p.colors.map((c, i) => ({ ...c, name_en: tr[`color_${i}`] ?? c.name_en })),
    variants: p.variants.map((v, i) => ({ ...v, label_en: tr[`variant_${i}_label`] ?? v.label_en, detail_en: tr[`variant_${i}_detail`] ?? v.detail_en })),
    specs: p.specs.map((s, i) => ({ ...s, label_en: tr[`spec_${i}_label`] ?? s.label_en, value_en: tr[`spec_${i}_value`] ?? s.value_en })),
  };
}
