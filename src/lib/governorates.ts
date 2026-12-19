export const GOVERNORATES = [
  { ar: "دمشق", en: "Damascus" },
  { ar: "ريف دمشق", en: "Rif Dimashq" },
  { ar: "حلب", en: "Aleppo" },
  { ar: "حمص", en: "Homs" },
  { ar: "حماة", en: "Hama" },
  { ar: "اللاذقية", en: "Latakia" },
  { ar: "طرطوس", en: "Tartus" },
  { ar: "إدلب", en: "Idlib" },
  { ar: "درعا", en: "Daraa" },
  { ar: "السويداء", en: "As-Suwayda" },
  { ar: "القنيطرة", en: "Quneitra" },
  { ar: "دير الزور", en: "Deir ez-Zor" },
  { ar: "الرقة", en: "Raqqa" },
  { ar: "الحسكة", en: "Al-Hasakah" },
] as const;

/** Orders store the Arabic governorate name. */
export const GOVERNORATE_VALUES = GOVERNORATES.map((g) => g.ar) as [string, ...string[]];
