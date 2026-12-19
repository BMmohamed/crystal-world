# CLAUDE.md — عالم الكريستال (Alam Al-Crystal)

## 1. Project Identity & Core Stack
- **Store Name:** عالم الكريستال / Alam Al-Crystal
- **Domain:** Luxury Homeware, Dinner Sets, Turkish Coffee Cups, Tableware & Decor in Syria (500+ products scale).
- **Languages:** Bilingual Arabic (`ar`, `dir="rtl"`, default) & English (`en`, `dir="ltr"`). Instant toggle persisted in cookie + `localStorage` (SSR-safe, zero direction flash).
- **Fallback Rule:** All `*_en` database fields are OPTIONAL. Always render `field_en || field_ar` in English mode so untranslated items never appear blank.
- **Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS v4, Supabase (PostgreSQL, Storage, Auth, RPC), Lucide React, Zod, `@google/genai` (admin-only auto-translation).
- **Deployment:** Vercel (Server Components + On-Demand ISR; NEVER pre-generate all product slugs at build time).
- **Invoice Prefix:** `CRY-` starting at `CRY-1001` via PostgreSQL sequence `crystal_invoice_seq`.

## 2. Visual Design System (STRICT FIDELITY TO `reference/`)
Use CSS logical properties (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`, `text-start`) everywhere so RTL and LTR mirror cleanly.
- **Colors:**
  - Page Background: `#FAF8F5` (Warm Ivory)
  - Card Surface: `#FFFFFF` with border `#EAE5DC`
  - Soft Surface (badges, trust strips, cart items): `#F4F0E8`
  - Primary Dark (top bar, primary CTAs, active option pills, `+` button, footer): `#181614`
  - Muted Text: `#78716C`
  - Accent Gold (WhatsApp CTA, active category border, active currency/lang, cart top border, count badge): `#C59B5F` (hover `#B0874E`)
- **Typography:** `Cairo` (Arabic) & `Plus Jakarta Sans` (English) via `next/font/google`. Use `tabular-nums` for all prices.
- **Key UI Patterns:**
  - **Top Bar (`#181614`):** Start: announcement (`توصيل آمن لجميع المحافظات السورية` / `Safe delivery across all Syrian governorates`). End: `USD | ل.س` currency switcher + `AR | EN` language switcher (active in `#C59B5F`).
  - **Header:** Start: menu button + wishlist icon with count. Center: circular logo + store name. End: cart bag icon with count. Product page header: Start back button, End borderless heart icon.
  - **Product Cards (2 cols mobile, 3 tablet, 4 desktop):** Rounded-2xl white card, `aspect-square` photo (`object-cover`), **borderless heart icon** in top corner, **floating circular `#181614` `+` quick-add button** in bottom corner of photo, bold title, muted short subtitle (e.g., `24 قطعة`), bold price.
  - **Floating Compact Cart Pill:** Fixed bottom-end (~1/3 mobile width, compact on desktop), `#181614` pill with subtle gold border, gold circular item-count badge + total. Hidden when cart is empty.
  - **Cart & Checkout Drawer:** Bottom sheet on mobile / side drawer on desktop (`rounded-t-3xl` + `2px` `#C59B5F` top border), item cards with `- qty +` steppers, inline checkout form (Name, Syrian Governorate select, Detailed Address, optional Notes), total row, gold pill CTA `تأكيد الطلب عبر واتساب` / `Confirm Order via WhatsApp`.

## 3. Scalability Architecture (400–500+ Products — CRITICAL)
1. **Server-Side Pagination Only:** NEVER fetch all rows of `products` to the client. Default page size: `20` on storefront, `25` in admin. Sync filters in URL (`?cat=&q=&sort=&inStock=&page=`).
2. **Fast Bilingual Search:** Maintain a trigger-updated `search_text` column combining normalized Arabic (`أ/إ/آ→ا`, `ة→ه`, `ى→ي`) + English name/subtitle + SKU, indexed with PostgreSQL `pg_trgm` GIN index. Debounce search input `300ms`.
3. **Automatic Client-Side WebP Compression:** In admin uploaders, compress every image in browser via `<canvas>` to `image/webp` (`maxWidth: 1200`, `quality: 0.82`) BEFORE uploading to Supabase Storage bucket `store-media`.
4. **On-Demand ISR:** Use `dynamicParams = true` on `/product/[slug]`; trigger `revalidatePath` / `revalidateTag` on every admin write.

## 4. Product Variants, Currency & AI Auto-Translation
- **Flexible Options per Product:**
  - `sku` (text, optional unique code e.g. `CR-104`).
  - `colors` (JSONB, optional): `[{ "name_ar": "ذهبي", "name_en": "Gold", "hex": "#C59B5F", "in_stock": true }]`
  - `variants` (JSONB, optional — set sizes/piece counts): `[{ "label_ar": "6 أشخاص", "label_en": "6 Persons", "detail_ar": "24 قطعة", "detail_en": "24 Pieces", "price_usd": 145, "in_stock": true }]`
  - `specs` (JSONB, optional): `[{ "label_ar": "الخامة", "label_en": "Material", "value_ar": "بورسلان فاخر", "value_en": "Fine Porcelain" }]`
- **Pricing Rule:** Selected variant `price_usd` overrides `base_price_usd`; otherwise use `base_price_usd`.
- **Smart Quick-Add (`+`):** Simple product (no colors & no variants) → instant add + toast. Has colors or variants → open `QuickAddModal`.
- **Dual Currency (`USD | SYP`):** Store prices in `USD`. Convert SYP via `store_settings.usd_to_syp_rate`, rounded adaptively: rate ≥ 5000 → nearest `1,000`, ≥ 500 → nearest `100`, else nearest `10` (`sypStep()` in `currency.ts` ≡ `public.syp_round()` in SQL).
- **AI Auto-Translation (Admin-Only, Save-Once):**
  - Admin-protected `/api/admin/translate` using `@google/genai` (`gemini-2.5-flash` via `GEMINI_API_KEY`) with strict JSON output tuned for luxury homeware terminology.
  - Supports single product/category one-click translate, auto-translate empty English fields on save (toggleable, default ON), and bulk auto-translate for untranslated items. Gracefully falls back to Arabic if `GEMINI_API_KEY` is missing.

## 5. Security & Verified WhatsApp Checkout (CRITICAL)
1. **NEVER trust client-sent prices or totals.**
2. `/api/orders/create` validates via Zod and calls security-definer RPC `create_verified_order` passing ONLY `{ customer_name, governorate, address, notes, display_currency, locale, items: [{ product_id, color_name_ar, variant_label_ar, quantity }] }`.
3. Server fetches authoritative prices from `products`, validates stock, locks `usd_to_syp_rate`, computes `total_usd` & `total_syp`, generates sequential `CRY-XXXX` + UUID `edit_token`, saves immutable item snapshot in `orders`, and returns verified totals + formatted Arabic WhatsApp URL (including `CRY-XXXX`, SKU, color/variant, totals, customer details, and tracking link).
4. **Customer Self-Service (`/order/[code]?token=...`):** Allowed to edit quantities/delivery details or cancel ONLY when `edit_token` matches AND `status === 'pending'`, with server-side recalculation via RPCs (`get_order_by_token`, `update_pending_order`, `cancel_pending_order`).
5. **Auth & RLS:** Protect `/admin/*` and `/api/admin/*` via Supabase Auth + Next.js Middleware. Public can only SELECT active catalog & settings; all mutations require authenticated admin or verified RPCs.

## 6. Database Schema (Supabase PostgreSQL)
- `categories`: `id`, `name_ar`, `name_en`, `slug (unique)`, `image_url`, `sort_order`, `is_active`, `created_at`
- `products`: `id`, `category_id (fk)`, `sku (unique, nullable)`, `name_ar`, `name_en`, `slug (unique)`, `subtitle_ar`, `subtitle_en`, `description_ar`, `description_en`, `base_price_usd (numeric)`, `compare_at_price_usd`, `images (text[])`, `colors (jsonb)`, `variants (jsonb)`, `specs (jsonb)`, `search_text (text)`, `in_stock (bool)`, `is_featured (bool)`, `is_active (bool)`, `sort_order (int)`, `created_at`, `updated_at`
- `orders`: `id`, `invoice_code (unique)`, `edit_token (uuid)`, `customer_name`, `governorate`, `address`, `notes`, `items (jsonb)`, `display_currency`, `exchange_rate_snapshot`, `total_usd`, `total_syp`, `status ('pending'|'confirmed'|'shipped'|'delivered'|'cancelled')`, `created_at`, `updated_at`
- `store_settings`: single-row (`id = 1`) with bilingual store name, announcement, hero badge/title, `logo_url`, `hero_image_url`, `whatsapp_number`, `usd_to_syp_rate`, `default_currency`, `instagram_url`, `facebook_url`, `updated_at`.
- **Required Indexes:** `GIN (search_text gin_trgm_ops)`, `products(category_id, is_active, sort_order)`, `products(is_active, created_at DESC)`, `orders(status, created_at DESC)`.

## 7. Engineering Discipline
- Organize cleanly: `src/components/{store,cart,product,admin,ui}`, `src/i18n/{ar.ts,en.ts,index.ts}`, `src/lib/{supabase,currency,image-compress}.ts`.
- Always run `npm run typecheck && npm run build` at the end of every phase and resolve all errors before reporting completion.
- Update the progress checkboxes in `PLAN.md` after finishing each phase.

## 8. Reference Screenshot Notes (observed from `reference/`)
Mobile RTL captures. Sizes below are approximate CSS px at a ~375px viewport; Tailwind classes are the target.

**Precedence:** where §1–7 and the screenshots disagree, §1–7 wins. Where §1–7 is silent or ambiguous, match the screenshots.

### `shot_2026-12-19_13-03-42.png` — Homepage
- **Page:** ivory background, ~12–16px side gutter (`px-3`/`px-4`), generous vertical rhythm (~24–32px between sections).
- **Top bar:** ~36px tall, small text (~13px). Announcement at start in white; `USD | ل.س` at end, active `USD` gold and bold, inactive muted, thin `|` divider.
- **Header:** ~56px, ivory, hairline bottom border. Start: hamburger + magnifier icon (24px outline, no button chrome). Center: ~40px circular logo (gold/black emblem) at the start side of the bold ~22px store name. End: bag outline icon with a **dark `#181614` circular badge, white digits**, overlapping its top-start corner.
- **Search bar:** directly below the header, full width, white, `rounded-2xl`, border `#EAE5DC`, ~48px tall, magnifier icon at start, muted placeholder `ابحث عن طقم سفرة، فناجين، كريستال...`.
- **Hero:** full-width card, `rounded-3xl`, **~1:1 aspect on mobile**, photo `object-cover` with a strong dark gradient (`#181614` → transparent) over the bottom ~60%. Content at bottom-start: small gold eyebrow (`تشكيلة الضيافة والكريستال`), 2-line bold white title (~30px, `فخامة الكريستال / تجمّل مائدتك`), white pill CTA with dark text + arrow pointing to the inline-end (`تصفح التشكيلة ←`).
- **Category strip:** horizontal scroll that bleeds off the end edge; square thumbnails ~64–70px, `rounded-2xl`, `object-cover`; label centered below (~13px, muted). Active (`الكل`): gold ring ~2–3px with a small inner gap and bold dark label.
- **Section header:** bold ~22px title at start (`وصل حديثاً`), small gold link at end (`عرض الكل ←`).
- **Product grid:** 2 cols, gap ~12–14px. Card: white, `rounded-2xl`, border `#EAE5DC`, inner padding ~8px. Photo **inset inside the card** (not full-bleed), `rounded-xl`, `aspect-square`. **Heart: top-end corner** of the photo (outline, no background). **`+`: bottom-end corner** of the photo, ~32px dark circle, white plus. Below photo: title (bold ~15px, single line, truncate), subtitle (muted ~13px), price (bold ~18px, `$145` format).
- **Packaging feature card:** white `rounded-3xl` bordered card; image on top (`rounded-2xl`, ~4:3); gold eyebrow `ضمان وصول آمن`; bold title `تغليف محكم لكل المحافظات`; muted 2-line paragraph.
- **Trust strip:** soft surface `#F4F0E8`, `rounded-2xl`, no border; 3 equal columns divided by thin vertical lines; 20px outline icon above a ~13px label (`تغليف مقاوم للكسر` box, `قطع أصلية مختارة` gem, `طلب مباشر واتساب` message).
- **WhatsApp inquiry card:** soft surface with border, `rounded-3xl`; bold title `عندك سؤال عن قطعة؟`; muted paragraph; full-width **dark `#181614` pill button** with message icon (`راسلنا عبر واتساب`).
- **Footer:** dark `#181614`. Logo + store name (white, bold), tagline `سوريا — توصيل آمن لكافة المحافظات` (light muted), inline links separated by small dots (`الأقسام · سياسة التغليف · تواصل معنا`), hairline divider, then `© 2026 عالم الكريستال` at start and Instagram / TikTok / WhatsApp outline icons at end.
- **Floating cart pill:** dark pill, ~1px gold border, ~52px tall, large shadow. Content: gold circular badge with dark count → gold bag icon → `عرض السلة · 187$` (white, bold).

### `shot_2026-12-19_13-04-09.png` — Product page
- **Header:** start: ~44px circular white button, border `#EAE5DC`, arrow pointing toward the inline-start (back). Center: logo + name. End: heart (the screenshot shows it in a matching circle button; §2 says borderless).
- **Gallery:** main photo inside a white bordered `rounded-3xl` card with ~8px padding; photo `rounded-2xl`, **~4:5 aspect** on mobile. Thumbnails: 3 equal columns, square, `rounded-2xl`; active has a ~2–3px gold border.
- **Title block:** bold ~28px title at start; stock badge pill at end (`متوفر`, soft surface, border, ~13px). Muted subtitle line (`24 قطعة · بورسلان فاخر للولائم والضيافة`). Price bold ~26px. Hairline divider below.
- **Options card:** white bordered `rounded-3xl`, ~16px padding. Each group: bold label at start (`اللون`, `حجم الطقم`), selected value at end (muted, e.g. `ذهبي` / `24 قطعة`). Color pills: `rounded-full`, ~40px tall, swatch dot + name; active = dark bg + white text, inactive = white with border. Divider between groups. Variant pills: 2-column equal-width grid, ~48px tall, `rounded-full`; active dark, inactive soft surface with border.
- **Specs card:** white bordered `rounded-3xl`; bold title (`مواصفات الطقم`); muted description paragraph; then rows with label (muted) at start and value (bold) at end, hairline dividers between rows.
- **Trust strip:** soft surface `rounded-2xl`, 2 columns with a center divider (`تغليف مقاوم للكسر` box icon, `توصيل لكل سوريا` truck icon).
- **Sticky bottom bar:** white with top hairline, safe-area padding. Start: dark pill CTA filling the remaining width (bag icon + `أضف إلى السلة · 145$`). End: quantity stepper in a bordered `rounded-full` container, `−` / qty / `+` as soft-surface circles.

### `shot_2026-12-19_13-08-43.png` — Cart & checkout bottom sheet
- **Backdrop:** page behind is blurred and dimmed (`backdrop-blur` + translucent dark overlay).
- **Sheet:** ivory bg, `rounded-t-3xl`, 2px gold top border, max height ~78vh, scrollable. Title row: bag icon + bold `سلة الطلبات` at start; ~40px circular close (X) button at end (soft surface, border). Hairline divider.
- **Item cards:** soft surface `#F4F0E8`, `rounded-2xl`, border; ~56px square thumbnail (`rounded-xl`) at start; bold title; muted detail line `ذهبي · 6 أشخاص · 145$`; at end a white `rounded-full` stepper with small soft circles `-` / qty / `+`.
- **Form section:** separated by a top hairline on a slightly darker ivory band. Row 1: 2-col grid, Name at start, Governorate select at end; labels above (~13px, dark). Row 2: full-width Detailed Address (placeholder `مثال: مدينة الباب · شارع السوق`). Inputs: white, `rounded-2xl`, border, ~48px tall.
- **Total row:** muted `الإجمالي` at start, bold ~24px `$187` at end.
- **CTA:** full-width **gold** pill (~52px), dark text + message icon, `تأكيد الطلب عبر واتساب`.

### Where the screenshots differ from §1–7 (resolved by the precedence rule above)
1. **Header start icons:** screenshot = menu + search; spec = menu + wishlist with count → follow spec (search stays in the full-width search bar).
2. **Top bar:** screenshot has no language switcher → add `AR | EN` after the currency switcher in the same style.
3. **Floating cart pill:** screenshot ≈ 47% width at bottom-start; spec ≈ 1/3 width at bottom-end → follow spec.
4. **Product page heart:** screenshot = bordered circle; spec = borderless → follow spec.
5. **Cart drawer:** screenshot has no Notes field → add optional Notes below Address. Product page: screenshot has no SKU → show SKU as in §4.
6. **Gold vs. dark (spec ambiguous, so match screenshots):** header count badges are dark `#181614` with white digits; the floating-pill badge is gold. Gold "WhatsApp CTA" means the checkout CTA; the homepage inquiry-card button stays dark.
