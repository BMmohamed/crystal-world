# PLAN.md — 6-Phase Execution Roadmap

- [x] **Phase 1 — Foundation, Bilingual i18n (`ar`/`en`), Design System & Homepage UI**
  - Setup Next.js 15 App Router, TypeScript, Tailwind CSS, dynamic SSR `lang`/`dir` via cookie + LocaleContext, `Cairo` & `Plus Jakarta Sans` fonts, exact color tokens, and `src/i18n/{ar.ts,en.ts}` with `pickLocale(ar, en)` fallback.
  - Create TypeScript models (`src/types/store.ts`) and ~30 realistic bilingual homeware mock items (with SKUs, single items, and multi-color/multi-variant sets).
  - Build Homepage: Top bar (`USD | ل.س`, `AR | EN`), Sticky Header, Debounced Search + Sort + In-Stock filter bar (URL-synced), Hero Banner, Category Thumbnail Strip, 2/3/4-col Product Grid with borderless heart & floating `+` button, Paginated "Load More" counter, Packaging & Trust Strip, WhatsApp Inquiry Card, Dark Footer.

- [x] **Phase 2 — Product Detail Page, Smart Quick-Add, Cart Checkout Drawer & Wishlist**
  - Build `CartContext` & `WishlistContext` persisted in `localStorage` (unique key `${productId}__${colorNameAr ?? ''}__${variantLabelAr ?? ''}` with bilingual labels).
  - Build Smart Quick-Add (`+`): instant add + toast for simple items; `QuickAddModal` bottom sheet for items with colors/variants.
  - Build `/product/[slug]`: minimal header, interactive gallery with thumbnails, SKU & stock badge, live price, Color pills, Set Size/Variant pills, Specs card, 2-col Trust strip, sticky bottom quantity stepper + Add-to-Cart CTA.
  - Build compact Floating Cart Pill (~1/3 mobile width) opening Cart & Checkout Bottom Sheet (2px gold top border, inline steppers, Syrian governorates select, Name, Address, Notes, Total, Zod validation, gold WhatsApp CTA).
  - Build `/wishlist` view accessible from header heart icon.

- [x] **Phase 3 — Supabase Schema (`pg_trgm`), Server Pagination & Verified WhatsApp Checkout RPC**
  - Write `supabase/migrations/`: `001_initial_schema.sql` (tables, `pg_trgm`, Arabic-normalized `search_text` trigger, indexes, `crystal_invoice_seq`, RLS, `store-media` bucket), `002_order_rpcs.sql` (`create_verified_order`, `get_order_by_token`, `update_pending_order`, `cancel_pending_order`), `003_seed_data.sql`.
  - Wire Homepage & `/api/products` to real server-side paginated Supabase queries (`limit 20`, filters, trigram search) and `/product/[slug]` with On-Demand ISR (`dynamicParams = true`).
  - Wire Checkout Drawer to `/api/orders/create`, persist `{ invoice_code, edit_token }` in `localStorage`, clear cart, and show Confirmation screen with one-tap Arabic WhatsApp invoice URL (with iOS fallback button) + tracking link.
  - Output exact Supabase migration steps and required `.env.local` keys.

- [x] **Phase 4 — Customer Self-Service Order Tracking, Editing & Cancellation**
  - Build bilingual `/order/[code]` page (reads `token` from query or `localStorage`): status stepper, full server-verified invoice, locked exchange rate, delivery details.
  - While `status === 'pending'` with valid token: allow editing quantities/removing items (min 1) & delivery info via `/api/orders/update` (`update_pending_order` RPC) + one-tap "Send Updated Order via WhatsApp", and cancelling via `/api/orders/cancel` (`cancel_pending_order` RPC) with confirmation modal.
  - Lock edits cleanly once confirmed/shipped/delivered.
  - Add "طلباتي الأخيرة / My Recent Orders" section inside the navigation drawer.

- [x] **Phase 5 — Scalable Admin Dashboard (500+ Products), Auto WebP Compression & Gemini AI Auto-Translation**
  - Build `/admin/login` (Supabase Auth) + Next.js Middleware securing `/admin/*` and `/api/admin/*`.
  - Build client-side WebP compressor (`src/lib/image-compress.ts`: `<canvas>` max 1200px, quality 0.82, showing before/after size).
  - Build `/api/admin/translate` using `@google/genai` (`gemini-2.5-flash` via `GEMINI_API_KEY`) for luxury-homeware Arabic→English JSON translation.
  - Build Admin views:
    - `/admin` (KPIs + stale pending orders cleanup tool).
    - `/admin/orders` (paginated, search by `CRY-XXXX`/name, status filter, server-verified WhatsApp comparison modal, 1-click status updates).
    - `/admin/products` (paginated 25/page, search by name/SKU, category & stock filters, **inline stock toggle**, **inline quick price edit**, **Duplicate Product button**, **Bulk Auto-Translate** button with progress bar, full editor with collapsible optional English fields + one-click translate + auto-translate-on-save toggle + multi-image WebP uploader + dynamic bilingual Colors/Variants/Specs builders).
    - `/admin/categories` (bilingual CRUD, sort order, active toggle, WebP upload, auto-translate).
    - `/admin/settings` (bilingual store texts, logo/hero WebP upload, WhatsApp number, `usd_to_syp_rate` live preview, socials).
  - Trigger on-demand cache revalidation on every admin mutation.

- [x] **Phase 6 — RTL/LTR Polish, SEO, Performance & Vercel Production Readiness**
  - Full responsive & RTL/LTR audit across Mobile (375px), Tablet (768px), Desktop (1280px+): zero horizontal overflow, mirrored icons/arrows, 2-col desktop product page, smooth cart drawer.
  - Dynamic bilingual `generateMetadata` + OpenGraph on Home and `/product/[slug]`, fast `src/app/sitemap.ts` (slug + updated_at only), `src/app/robots.ts` (disallow `/admin`, `/order`).
  - Branded bilingual `not-found.tsx`, `error.tsx`, and skeleton `loading.tsx` states.
  - Configure `next.config.ts` `images.remotePatterns` for Supabase Storage.
  - Final `npm run typecheck && npm run lint && npm run build` audit + Vercel pre-deploy checklist.

---

## Progress Log
- **2026-12-19 — Phase 1 done.** Next.js 15.5 + Tailwind 4.3 scaffolded; `typecheck`, `lint`, `build` pass. Locale is cookie-driven via `src/middleware.ts`, which rewrites clean URLs to `app/[locale]/…` (keeps pages ISR-friendly, no direction flash). Currency switches with no flash via `<html data-currency>` + `usd:`/`syp:` Tailwind variants. Mock photos in `public/mock/` were cut from `reference/` (logo is low-res — replace via settings). Catalog access lives in `src/lib/catalog.ts` (mock now, Supabase in Phase 3); `/api/products` serves Load More.
- **Phase 2 done.** Cart/Wishlist contexts (localStorage), toast, smart quick-add + `QuickAddModal`, `/product/[slug]` (on-demand ISR, `generateStaticParams` returns `[]`), floating cart pill, cart & checkout sheet (Zod), `/wishlist`. Checkout already posts to `/api/orders/create`; without Supabase env an in-memory store in `src/lib/orders.ts` applies the same server-pricing rules.
- **Phase 3 done (code).** `supabase/migrations/001–003` (schema, pg_trgm search trigger, RLS, `store-media` bucket, order RPCs, seed generated by `scripts/generate-seed.mjs`). `src/lib/catalog.ts` dispatches to `catalog-db.ts` when Supabase env is set (cached with tag `catalog`), else mock. Order API routes call the RPCs. **Not yet run against a real Supabase project** — keys are needed; see `SETUP.md`.
- **Phase 4 done.** `/order/[code]` (token from `?token=` or localStorage), status stepper, locked-rate invoice, edit quantities/remove items/delivery while pending, "send updated order via WhatsApp", cancel with confirmation; recent orders in the nav drawer.
- **Phase 5 done.** Arabic admin at `/admin` (login, dashboard KPIs + stale-order cleanup, orders with server-verified WhatsApp invoice, products 25/page with inline stock/price, duplicate, bulk translate progress, full editor, categories, settings). Every write calls `revalidateCatalog()`. Images are compressed to WebP in the browser, then uploaded to `store-media` (demo mode: `public/uploads`). Gemini translation in `src/lib/translate.ts`; without `GEMINI_API_KEY` the buttons are disabled and saves keep Arabic only. Without Supabase env in dev, admin runs in **demo mode** on the in-memory mock (kept on `globalThis`); in production without env it is locked.
- **Phase 6 done.** Audit at 375/768/1280 in AR (RTL) and EN (LTR): no horizontal overflow; product page is 2 columns from `md`. Added `sitemap.ts` (slug + updated_at), `robots.ts` (disallows /admin, /order, /api, /wishlist), branded bilingual `not-found`, `error`, `global-error`, a homepage skeleton `loading.tsx` (kept off the product page so missing products return a real 404), `next.config.ts` image `remotePatterns` for Supabase Storage + security headers. `typecheck`, `lint` and `build` pass.
- **Audit (all phases).** Ran migrations 001–003 for real in PGlite (Postgres 17 in-process) with stubs for Supabase's `auth`/`storage` schemas. Results: server pricing ignores client totals, `CRY-1001…` is sequential, bad items, out-of-stock, wrong tokens and edits after cancel are rejected, edits keep the locked rate, and RLS as `anon` hides orders and blocks writes (only the RPCs work). Fixes:
  - The seed now actually fills `store_settings`.
  - Demo/mock data is refused on Vercel; missing keys fail the build instead.
  - Settings no longer fall back to mock values (that would have sent the WhatsApp link to the placeholder number).
  - `/api/products` has no CDN TTL, so no stale prices after admin edits.
  - WebP resize is width-based (1200px), with a Safari no-WebP guard.
  - Translate returns a clean 502 when Gemini fails.
  - EN toolbar and header no longer overflow on 320–375px phones.
- **Left for the owner:** create the Supabase project, run migrations, add env keys and an admin user — step by step in `SETUP.md`. Replace the low-res logo and the placeholder WhatsApp number from `/admin/settings`.

- **2026-12-19 — Live Supabase connected** (project ref `oxbjlkcuzsqbbnnaxnwd`): migrations 001–003 applied, plus explicit table grants (new projects don't auto-grant to `anon`/`authenticated`) and revoked `cleanup_stale_pending_orders` / `order_public_json` from `anon`; both are folded back into 001/002. Verified end to end via the app: pagination 20+10/30, Arabic search, server-priced order CRY-xxxx ($558 for a client-sent `total_usd: 1`), update / wrong token / cancel / locked, admin routes 401 → login. Test order deleted and the invoice sequence reset to CRY-1001.
