# SETUP — تشغيل عالم الكريستال

## 1) التشغيل المحلي (بدون أي مفاتيح)
```powershell
npm install
npm run dev
```
- المتجر: http://localhost:3000 — يعمل على بيانات تجريبية (30 منتج، 7 أقسام).
- لوحة التحكم: http://localhost:3000/admin — **وضع تجريبي** بدون تسجيل دخول؛ التعديلات تُحفظ في ذاكرة الخادم وتضيع عند إعادة التشغيل، والصور المرفوعة تُحفظ في `public/uploads/`.
- الطلبات تُسعَّر على الخادم وتبدأ من `CRY-1001`.

## 2) Supabase (قاعدة البيانات الحقيقية)
1. أنشئ مشروعاً على supabase.com.
2. من **SQL Editor** شغّل الملفات بالترتيب:
   - `supabase/migrations/001_initial_schema.sql` (الجداول، البحث pg_trgm، RLS، حاوية الصور `store-media`)
   - `supabase/migrations/002_order_rpcs.sql` (دوال الطلبات الموثقة)
   - `supabase/migrations/003_seed_data.sql` (اختياري: البيانات التجريبية)
3. من **Authentication → Users** أنشئ مستخدماً بالبريد وكلمة المرور الخاصة بك.
4. اجعله مسؤولاً (SQL Editor) — ضع بريدك مكان النص:
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'YOUR-EMAIL@example.com';
   ```
5. انسخ `.env.example` إلى `.env.local` واملأ القيم من **Project Settings → API**:
   ```
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...   # سري — للخادم فقط
   GEMINI_API_KEY=...              # اختياري — للترجمة الآلية
   ```
6. أعد تشغيل `npm run dev` وادخل من `/admin/login`.

> لتحديث البيانات التجريبية بعد تعديل `src/data/mock/*`: `node scripts/generate-seed.mjs`.

## 3) الترجمة الآلية (Gemini)
- احصل على مفتاح من Google AI Studio وضعه في `GEMINI_API_KEY`.
- بدونه: أزرار الترجمة معطلة، وتُعرض الحقول العربية في الوضع الإنجليزي (لا شيء يظهر فارغاً).

## 4) النشر على Vercel — قائمة التحقق
- [ ] ارفع المشروع إلى GitHub واستورده في Vercel (Framework: Next.js).
- [ ] أضف متغيرات البيئة الخمسة أعلاه في **Settings → Environment Variables**، و`NEXT_PUBLIC_SITE_URL` = الدومين النهائي (يُستخدم في روابط تتبع الطلب، sitemap، OpenGraph).
- [ ] تأكد أن `SUPABASE_SERVICE_ROLE_KEY` **ليس** بادئته `NEXT_PUBLIC_`.
- [ ] في Supabase → Authentication → URL Configuration أضف دومينك إلى Site URL.
- [ ] من الإعدادات في لوحة التحكم: رقم واتساب الحقيقي (أرقام فقط، مثل `9639XXXXXXXX`)، سعر الصرف، الشعار (الشعار الحالي منخفض الدقة)، صورة البانر.
- [ ] جرّب طلباً كاملاً: سلة ← تأكيد ← واتساب ← صفحة التتبع ← المطابقة في `/admin/orders`.
- [ ] على Vercel لا توجد بيانات تجريبية إطلاقاً: إن نقصت مفاتيح Supabase يفشل البناء برسالة `Supabase is not configured`، ولا يُقبل أي طلب في الذاكرة.
- [ ] رفع الصور يعمل من أي متصفح: يُضغط إلى WebP، وفي Safari / iPhone (الذي لا يدعم ترميز WebP) يُضغط تلقائياً إلى JPEG بنفس الحجم (1200px) والجودة (0.82).

## ملاحظات أمان
- العميل يرسل فقط: معرّف المنتج، اللون/الحجم، الكمية، وبيانات التوصيل. الأسعار والإجماليات وسعر الصرف تُحسب داخل `create_verified_order` في قاعدة البيانات.
- تعديل/إلغاء الطلب من الزبون يتطلب `edit_token` وحالة `pending`.
- كل مسارات `/api/admin/*` تتحقق من الجلسة ومن جدول `admin_users`.

## Backup & Restore

- **Admin → النسخ الاحتياطي (`/admin/backup`)**: download a full JSON backup (settings, categories, products, orders) or a products CSV for Excel; restore a JSON backup after a preview (update/insert counts, conflict check). Restore upserts by id and never deletes; orders are restored only if you tick the option. Apply `supabase/migrations/004_backup.sql` first.
- **Local full backup**: `npm run backup` → `backups/db/*.json` (same format, restorable from the admin page) + every file of the `store-media` bucket in `backups/media/` (incremental). Needs `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`. `backups/` is git-ignored because it contains customer data — keep copies somewhere safe (external drive / private cloud).
