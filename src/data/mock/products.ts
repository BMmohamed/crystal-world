import type { Product, ProductColor, ProductSpec, ProductVariant } from "@/types/store";
import { buildSearchText } from "@/lib/search";

const color = (name_ar: string, name_en: string, hex: string, in_stock = true): ProductColor => ({
  name_ar,
  name_en,
  hex,
  in_stock,
});
const GOLD = color("ذهبي", "Gold", "#C59B5F");
const SILVER = color("فضي", "Silver", "#BDBDBD");
const BLACK = color("أسود", "Black", "#181614");
const IVORY = color("عاجي", "Ivory", "#F1E9DA");
const BEIGE = color("بيج", "Beige", "#D6C1A1");
const GREY = color("رمادي", "Grey", "#86817B");

const variant = (
  label_ar: string,
  label_en: string,
  detail_ar: string,
  detail_en: string,
  price_usd: number,
  in_stock = true,
): ProductVariant => ({ label_ar, label_en, detail_ar, detail_en, price_usd, in_stock });

const spec = (label_ar: string, label_en: string, value_ar: string, value_en?: string): ProductSpec => ({
  label_ar,
  label_en,
  value_ar,
  value_en: value_en ?? null,
});

const MATERIAL = (ar: string, en: string) => spec("الخامة", "Material", ar, en);
const ORIGIN = (ar: string, en: string) => spec("بلد المنشأ", "Country of Origin", ar, en);
const PIECES = (ar: string, en: string) => spec("عدد القطع", "Pieces", ar, en);
const SIZE = (ar: string, en: string) => spec("الأبعاد", "Dimensions", ar, en);

type Seed = Omit<
  Product,
  "search_text" | "is_active" | "updated_at" | "created_at" | "sort_order" | "colors" | "variants" | "specs" | "in_stock" | "is_featured"
> &
  Partial<Pick<Product, "colors" | "variants" | "specs" | "in_stock" | "is_featured">>;

/** Newest first: the first seed is the most recently added product. */
const seeds: Seed[] = [
  {
    id: "p01", category_id: "c1", sku: "CR-101", slug: "gold-rimmed-dinner-set",
    name_ar: "طقم سفرة بأطراف ذهبية", name_en: "Gold-Rimmed Dinner Set",
    subtitle_ar: "24 قطعة", subtitle_en: "24 Pieces",
    description_ar: "طقم سفرة فاخر مصنوع من البورسلان النقي عالي التحمل مع أطراف مطلية بالذهب الدافئ، مثالي للموائد الراقية والضيافة العربية.",
    description_en: "A luxury dinner set in pure, durable porcelain with warm gold-plated rims, made for elegant tables and Arabic hospitality.",
    base_price_usd: 145, images: ["/mock/dinner.webp", "/mock/main.webp", "/mock/vase.webp", "/mock/showroom.webp"],
    colors: [GOLD, SILVER, BLACK],
    variants: [
      variant("6 أشخاص", "6 Persons", "24 قطعة", "24 Pieces", 145),
      variant("12 شخص", "12 Persons", "48 قطعة", "48 Pieces", 265),
    ],
    specs: [MATERIAL("بورسلان فاخر", "Fine Porcelain"), PIECES("24 قطعة (6 أشخاص)", "24 pieces (6 persons)"), SIZE("أطباق 27 / 21 / 15 سم", "Plates 27 / 21 / 15 cm"), ORIGIN("تركيا", "Turkey")],
    is_featured: true,
  },
  {
    id: "p02", category_id: "c2", sku: "CR-201", slug: "turkish-coffee-cup-set",
    name_ar: "طقم فناجين قهوة تركية", name_en: "Turkish Coffee Cup Set",
    subtitle_ar: "12 قطعة", subtitle_en: "12 Pieces",
    description_ar: "فناجين قهوة تركية من البورسلان الأبيض بقاعدة ذهبية وصحون مطابقة، لضيافة تليق بضيوفك.",
    description_en: "White porcelain Turkish coffee cups on gilded pedestals with matching saucers — hospitality worthy of your guests.",
    base_price_usd: 42, images: ["/mock/coffee.webp"],
    colors: [GOLD, SILVER],
    variants: [
      variant("6 فناجين", "6 Cups", "12 قطعة", "12 Pieces", 42),
      variant("12 فنجان", "12 Cups", "24 قطعة", "24 Pieces", 78),
    ],
    specs: [MATERIAL("بورسلان مع طلاء ذهبي", "Porcelain with gold plating"), SIZE("سعة الفنجان 90 مل", "Cup capacity 90 ml"), ORIGIN("تركيا", "Turkey")],
    is_featured: true,
  },
  {
    id: "p03", category_id: "c3", sku: "CR-301", slug: "turkish-crystal-candy-dish",
    name_ar: "ضيافة كريستال تركي", name_en: "Turkish Crystal Candy Dish",
    subtitle_ar: "3 قطع", subtitle_en: "3 Pieces",
    description_ar: "سكرية ضيافة من الكريستال الشفاف على شكل زهرة اللوتس بغطاء ذهبي مزخرف.",
    description_en: "A clear crystal lotus-shaped candy dish crowned with an ornate gold lid.",
    base_price_usd: 68, images: ["/mock/crystal.webp"],
    specs: [MATERIAL("كريستال ومعدن مطلي", "Crystal & plated metal"), SIZE("الارتفاع 32 سم", "Height 32 cm"), ORIGIN("تركيا", "Turkey")],
  },
  {
    id: "p04", category_id: "c4", sku: "CR-401", slug: "luxury-gold-candelabra",
    name_ar: "شمعدان ذهبي فاخر", name_en: "Luxury Gold Candelabra",
    subtitle_ar: "قطعة واحدة", subtitle_en: "Single Piece",
    description_ar: "شمعدان بخمسة أذرع بلمسات ذهبية ورخام أبيض مع قطرات كريستال متدلية.",
    description_en: "A five-arm candelabra with gold accents, white marble and hanging crystal drops.",
    base_price_usd: 95, images: ["/mock/candle.webp"],
    specs: [MATERIAL("معدن مطلي ورخام", "Plated metal & marble"), SIZE("الارتفاع 58 سم", "Height 58 cm")],
  },
  {
    id: "p05", category_id: "c5", sku: "CR-501", slug: "black-ceramic-cookware-set",
    name_ar: "طقم طناجر سيراميك أسود", name_en: "Black Ceramic Cookware Set",
    subtitle_ar: "8 قطع", subtitle_en: "8 Pieces",
    description_ar: "طناجر سيراميك مضلعة غير لاصقة بأغطية زجاجية مقاومة للحرارة، تناسب جميع أنواع المواقد.",
    description_en: "Ribbed non-stick ceramic pots with heat-resistant glass lids, suitable for every stovetop.",
    base_price_usd: 115, compare_at_price_usd: 135, images: ["/mock/pots.webp"],
    colors: [BLACK, GREY, color("بيج", "Beige", "#D6C1A1", false)],
    variants: [
      variant("8 قطع", "8 Pieces", "4 طناجر", "4 Pots", 115),
      variant("10 قطع", "10 Pieces", "5 طناجر", "5 Pots", 139),
    ],
    specs: [MATERIAL("ألمنيوم مصبوب بطبقة سيراميك", "Cast aluminium, ceramic coating"), ORIGIN("تركيا", "Turkey")],
    is_featured: true,
  },
  {
    id: "p06", category_id: "c6", sku: "CR-601", slug: "hospitality-gift-box",
    name_ar: "صندوق ضيافة وهدايا", name_en: "Hospitality Gift Box",
    subtitle_ar: "طقم كامل", subtitle_en: "Complete Set",
    description_ar: "طقم ملاعق وشوك مذهبة في صندوق هدايا فاخر، هدية مثالية للمناسبات والأعراس.",
    description_en: "A gilded cutlery set in a luxury presentation box — the perfect gift for weddings and occasions.",
    base_price_usd: 130, images: ["/mock/giftbox.webp"],
    colors: [GOLD, SILVER],
    specs: [MATERIAL("ستانلس ستيل مطلي", "Plated stainless steel"), PIECES("36 قطعة", "36 pieces")],
  },
  {
    id: "p07", category_id: "c7", sku: "CR-701", slug: "velvet-dining-chair",
    name_ar: "كرسي سفرة مخمل", name_en: "Velvet Dining Chair",
    subtitle_ar: "قطعة واحدة", subtitle_en: "Single Piece",
    description_ar: "كرسي سفرة منجد بالمخمل مع ظهر كابتونيه وإطار ذهبي رفيع وأرجل خشبية سوداء.",
    description_en: "An upholstered velvet dining chair with a tufted back, slim gold piping and black wooden legs.",
    base_price_usd: 125, images: ["/mock/chair.webp"],
    colors: [IVORY, BEIGE, BLACK],
    specs: [MATERIAL("مخمل وخشب زان", "Velvet & beech wood"), SIZE("ارتفاع الظهر 98 سم", "Back height 98 cm")],
  },
  {
    id: "p08", category_id: "c4", sku: "CR-402", slug: "gold-decorative-vase",
    name_ar: "فازة ذهبية ديكور", name_en: "Gold Decorative Vase",
    subtitle_ar: "قطعة واحدة", subtitle_en: "Single Piece",
    description_ar: "فازة كأسية ذهبية على قاعدة مرآة مع قطرات كريستال، تأتي مع تنسيق ورد صناعي.",
    description_en: "A gold goblet vase on a mirrored base with crystal drops, styled with an artificial floral arrangement.",
    base_price_usd: 55, images: ["/mock/vase.webp"],
    specs: [MATERIAL("معدن مطلي ومرآة", "Plated metal & mirror"), SIZE("الارتفاع 45 سم", "Height 45 cm")],
  },
  {
    id: "p09", category_id: "c1", sku: "CR-102", slug: "royal-porcelain-dinner-set",
    name_ar: "طقم سفرة بورسلان ملكي", name_en: "Royal Porcelain Dinner Set",
    subtitle_ar: "36 قطعة", subtitle_en: "36 Pieces",
    base_price_usd: 210, compare_at_price_usd: 240, images: ["/mock/main.webp", "/mock/dinner.webp"],
    colors: [GOLD, SILVER],
    variants: [
      variant("6 أشخاص", "6 Persons", "36 قطعة", "36 Pieces", 210),
      variant("12 شخص", "12 Persons", "72 قطعة", "72 Pieces", 385),
    ],
    specs: [MATERIAL("بورسلان عظمي", "Bone china"), ORIGIN("تركيا", "Turkey")],
    is_featured: true,
  },
  {
    id: "p10", category_id: "c2", sku: "CR-202", slug: "gilded-arabic-coffee-cups",
    name_ar: "فناجين قهوة عربية مذهبة", name_en: "Gilded Arabic Coffee Cups",
    subtitle_ar: "6 قطع", subtitle_en: "6 Pieces",
    base_price_usd: 28, images: ["/mock/coffee.webp"],
  },
  {
    id: "p11", category_id: "c3", sku: "CR-302", slug: "crystal-sugar-bowl-gold-lid",
    name_ar: "سكرية كريستال بغطاء ذهبي", name_en: "Crystal Sugar Bowl with Gold Lid",
    subtitle_ar: "قطعة واحدة", subtitle_en: "Single Piece",
    base_price_usd: 39, images: ["/mock/crystal.webp"],
  },
  {
    id: "p12", category_id: "c5", sku: "CR-502", slug: "granite-pressure-cooker",
    name_ar: "طنجرة ضغط جرانيت", name_en: "Granite Pressure Cooker",
    subtitle_ar: "سعة 7 لتر", subtitle_en: "7 L capacity",
    base_price_usd: 69, images: ["/mock/pots.webp"],
    variants: [
      variant("5 لتر", "5 L", "للعائلة الصغيرة", "Small family", 59),
      variant("7 لتر", "7 L", "للعائلة الكبيرة", "Large family", 69),
    ],
  },
  {
    id: "p13", category_id: "c1", sku: "CR-103", slug: "classic-white-dinner-set",
    name_ar: "طقم سفرة كلاسيكي أبيض", name_en: "Classic White Dinner Set",
    subtitle_ar: "18 قطعة", subtitle_en: "18 Pieces",
    base_price_usd: 98, images: ["/mock/main.webp"],
    specs: [MATERIAL("بورسلان", "Porcelain"), PIECES("18 قطعة", "18 pieces")],
  },
  {
    id: "p14", category_id: "c3", sku: "CR-303", slug: "crystal-glass-set",
    name_ar: "طقم كاسات كريستال", name_en: "Crystal Glass Set",
    subtitle_ar: "6 قطع", subtitle_en: "6 Pieces",
    base_price_usd: 54, images: ["/mock/crystal.webp"],
    variants: [
      variant("6 كاسات", "6 Glasses", "6 قطع", "6 Pieces", 54),
      variant("12 كاسة", "12 Glasses", "12 قطعة", "12 Pieces", 98),
    ],
  },
  {
    // English fields left empty on purpose (fallback demo).
    id: "p15", category_id: "c2", sku: "CR-203", slug: "copper-coffee-serving-tray",
    name_ar: "صينية تقديم قهوة نحاسية", name_en: null,
    subtitle_ar: "قطعة واحدة", subtitle_en: null,
    base_price_usd: 35, images: ["/mock/coffee.webp"],
  },
  {
    id: "p16", category_id: "c4", sku: "CR-403", slug: "small-crystal-candle-holder",
    name_ar: "شمعدان كريستال صغير", name_en: "Small Crystal Candle Holder",
    subtitle_ar: "قطعتان", subtitle_en: "Pair",
    base_price_usd: 32, images: ["/mock/candle.webp"],
    colors: [GOLD, SILVER],
  },
  {
    id: "p17", category_id: "c6", sku: "CR-602", slug: "gilded-cutlery-set",
    name_ar: "طقم ملاعق مذهبة", name_en: "Gilded Cutlery Set",
    subtitle_ar: "24 قطعة", subtitle_en: "24 Pieces",
    base_price_usd: 76, images: ["/mock/giftbox.webp"],
    colors: [GOLD, SILVER, BLACK],
  },
  {
    id: "p18", category_id: "c1", sku: "CR-104", slug: "gilded-serving-platter-set",
    name_ar: "طقم صحون تقديم مذهبة", name_en: "Gilded Serving Platter Set",
    subtitle_ar: "3 قطع", subtitle_en: "3 Pieces",
    base_price_usd: 64, images: ["/mock/dinner.webp"],
    colors: [GOLD, SILVER],
  },
  {
    id: "p19", category_id: "c3", sku: "CR-304", slug: "crystal-fruit-bowl",
    name_ar: "صحن فواكه كريستال", name_en: "Crystal Fruit Bowl",
    subtitle_ar: "قطعة واحدة", subtitle_en: "Single Piece",
    base_price_usd: 47, images: ["/mock/crystal.webp"], in_stock: false,
  },
  {
    // English fields left empty on purpose (fallback demo).
    id: "p20", category_id: "c4", sku: "CR-404", slug: "ornate-gold-incense-burner",
    name_ar: "مبخرة ذهبية مزخرفة", name_en: null,
    subtitle_ar: "قطعة واحدة", subtitle_en: null,
    base_price_usd: 44, images: ["/mock/vase.webp"],
  },
  {
    id: "p21", category_id: "c5", sku: "CR-503", slug: "granite-frying-pan-set",
    name_ar: "طقم مقالي جرانيت", name_en: "Granite Frying Pan Set",
    subtitle_ar: "3 قطع", subtitle_en: "3 Pieces",
    base_price_usd: 58, images: ["/mock/pots.webp"],
    colors: [BLACK, GREY],
  },
  {
    id: "p22", category_id: "c7", sku: "CR-702", slug: "side-serving-table",
    name_ar: "طاولة تقديم جانبية", name_en: "Side Serving Table",
    subtitle_ar: "قطعة واحدة", subtitle_en: "Single Piece",
    base_price_usd: 160, images: ["/mock/showroom.webp"],
  },
  {
    id: "p23", category_id: "c2", sku: "CR-204", slug: "luxury-tea-coffee-set",
    name_ar: "طقم شاي وقهوة فاخر", name_en: "Luxury Tea & Coffee Set",
    subtitle_ar: "26 قطعة", subtitle_en: "26 Pieces",
    base_price_usd: 96, images: ["/mock/coffee.webp"],
    colors: [GOLD, SILVER],
    is_featured: true,
  },
  {
    id: "p24", category_id: "c1", sku: "CR-105", slug: "porcelain-soup-set",
    name_ar: "طقم شوربة بورسلان", name_en: "Porcelain Soup Set",
    subtitle_ar: "7 قطع", subtitle_en: "7 Pieces",
    base_price_usd: 58, images: ["/mock/dinner.webp"], in_stock: false,
  },
  {
    id: "p25", category_id: "c3", sku: "CR-305", slug: "chocolate-serving-set",
    name_ar: "طقم ضيافة شوكولا", name_en: "Chocolate Serving Set",
    subtitle_ar: "5 قطع", subtitle_en: "5 Pieces",
    base_price_usd: 72, images: ["/mock/crystal.webp"],
    colors: [GOLD, SILVER],
  },
  {
    id: "p26", category_id: "c4", sku: "CR-405", slug: "decorative-vase-trio",
    name_ar: "طقم فازات ديكور", name_en: "Decorative Vase Trio",
    subtitle_ar: "3 قطع", subtitle_en: "3 Pieces",
    base_price_usd: 88, images: ["/mock/vase.webp"],
  },
  {
    id: "p27", category_id: "c6", sku: "CR-603", slug: "dessert-spoon-set",
    name_ar: "طقم ملاعق حلويات", name_en: "Dessert Spoon Set",
    subtitle_ar: "6 قطع", subtitle_en: "6 Pieces",
    base_price_usd: 24, images: ["/mock/giftbox.webp"],
  },
  {
    id: "p28", category_id: "c5", sku: "CR-504", slug: "stainless-steel-pot-set",
    name_ar: "طقم أواني ستانلس ستيل", name_en: "Stainless Steel Pot Set",
    subtitle_ar: "12 قطعة", subtitle_en: "12 Pieces",
    base_price_usd: 129, images: ["/mock/pots.webp"], in_stock: false,
  },
  {
    id: "p29", category_id: "c7", sku: "CR-703", slug: "dining-chair-set-of-six",
    name_ar: "طقم كراسي سفرة 6 قطع", name_en: "Dining Chair Set of Six",
    subtitle_ar: "6 كراسي", subtitle_en: "6 Chairs",
    base_price_usd: 690, compare_at_price_usd: 780, images: ["/mock/chair.webp"],
    colors: [IVORY, BEIGE],
  },
  {
    id: "p30", category_id: "c2", sku: null, slug: "copper-coffee-pot",
    name_ar: "ركوة قهوة نحاس", name_en: "Copper Coffee Pot",
    subtitle_ar: "قطعة واحدة", subtitle_en: "Single Piece",
    base_price_usd: 22, images: ["/mock/coffee.webp"],
  },
];

const NEWEST = Date.parse("2026-12-18T12:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;

const __g = globalThis as unknown as { __crystalMockProducts?: Product[] };
/** Shared across Next's route-handler and page bundles so demo-mode admin edits show up everywhere. */
export const mockProducts: Product[] = (__g.__crystalMockProducts ??= seeds.map((seed, index) => {
  const created = new Date(NEWEST - index * DAY).toISOString();
  return {
    colors: [],
    variants: [],
    specs: [],
    in_stock: true,
    is_featured: false,
    ...seed,
    search_text: buildSearchText([seed.name_ar, seed.name_en, seed.subtitle_ar, seed.subtitle_en, seed.sku]),
    is_active: true,
    sort_order: index + 1,
    created_at: created,
    updated_at: created,
  };
}));
