# استقرار خانه‌نما (Vercel + Neon + R2 + Upstash)

> ⚠️ **ورود در production:** پیامک واقعی هنوز وصل نیست (فقط Mock). بدون `DEMO_SHOW_OTP=true` ورود در production عمداً غیرفعال است. برای **دموی رزومه** این را `true` بگذارید (هر کسی می‌تواند وارد شود و داده‌ی واقعی حساس نگیرید). برای سرویس واقعی ابتدا ارائه‌دهنده‌ی پیامک (مثلاً Kavenegar/Ghasedak) را به رابط `SmsProvider` وصل کنید.

## ۱) پیش‌نیازها
| سرویس | کاربرد | رایگان؟ |
|---|---|---|
| GitHub | مخزن؛ اتصال به Vercel | بله |
| Vercel | میزبانی Next.js + Cron | Hobby |
| Neon | Postgres | بله |
| Cloudflare R2 | تصاویر آگهی | سقف رایگان |
| Upstash Redis | محدودیت نرخ توزیع‌شده | بله |

## ۲) دیتابیس (Neon)
1. پروژه بسازید. دو آدرس بردارید: **Pooled** (`DATABASE_URL`، با `?pgbouncer=true&sslmode=require`) و **Direct** (`DIRECT_URL`).
2. **پوشه‌ی `prisma/migrations` هنوز در مخزن نیست** (از این محیط ساخته نشد). روی سیستم خودتان یک‌بار، با `.env.local`:
   ```bash
   npm install
   npm run db:migrate -- --name init   # یک migration برای کل schema (همه‌ی مدل‌های فازهای ۳ تا ۸)
   git add prisma/migrations && git commit -m "chore(db): initial migration"
   ```
   برای محیط‌های بعدی (Production) فقط `npm run db:deploy`. اگر قبلاً چند migration جدا زده‌اید، همان‌ها معتبرند.
3. اولین مدیر (کاربر باید یک‌بار وارد سایت شده باشد):
   ```sql
   INSERT INTO "UserRole"("userId","role") VALUES ('<user id>','ADMIN');
   ```
4. قفل دفتر حسابرسی: بخش «دفتر حسابرسی» در `docs/SECURITY.md`.

## ۳) تصاویر (R2)
باکت بسازید، دسترسی عمومی (r2.dev یا دامنه‌ی خودتان) را فعال کنید، یک API Token با دسترسی Object Read & Write روی همین باکت بسازید. مقادیر `R2_*` را بگذارید. `R2_PUBLIC_URL` بدون `/` پایانی و با https.

## ۴) محدودیت نرخ (Upstash)
یک دیتابیس Redis بسازید و `UPSTASH_REDIS_REST_URL` و `UPSTASH_REDIS_REST_TOKEN` را بردارید.

## ۵) نقشه
پیش‌فرض OpenStreetMap بدون کلید. برای نشان (یا هر ارائه‌دهنده‌ی سازگار با MapLibre): آدرس کامل https استایل را از پنل ارائه‌دهنده در `NEXT_PUBLIC_MAP_STYLE_URL` بگذارید؛ دامنه‌اش خودکار به CSP (`img-src` و `connect-src`) اضافه می‌شود. پس از تغییر، دوباره build کنید.
> سیاست OSM: کاشی‌های عمومی برای ترافیک سنگین تولیدی مناسب نیستند؛ برای سرویس واقعی نشان یا ارائه‌دهنده‌ی کاشی با قرارداد استفاده کنید.

## ۶) Vercel
1. Import از GitHub؛ Framework: Next.js (خودکار).
2. Environment Variables (Production):

| کلید | مقدار |
|---|---|
| `SESSION_SECRET` | `openssl rand -base64 48` |
| `DATABASE_URL`, `DIRECT_URL` | Neon |
| `DEMO_SHOW_OTP` | `true` فقط برای دمو |
| `AUTO_APPROVE` | `false` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | R2 |
| `CRON_SECRET` | ≥۱۶ نویسه‌ی تصادفی |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash |
| `NEXT_PUBLIC_MAP_STYLE_URL` | طبق بالا (اختیاری) |

3. قبل از Deploy روی سیستم خودتان: `npm run check:env` (خروجی غیرصفر = استقرار نکنید).
4. Cron یادآور از `vercel.json` خوانده می‌شود (روزانه ۰۶:۰۰ UTC). در پلن Hobby فقط روزی یک‌بار مجاز است.
5. دامنه: Settings → Domains. HTTPS خودکار؛ HSTS از قبل فعال است — فقط وقتی مطمئنید دامنه همیشه HTTPS خواهد بود `preload` را ثبت کنید.

## ۷) بعد از استقرار (چک‌لیست)
- [ ] `GET /api/health` ⇒ `{"ok":true}`
- [ ] ورود با OTP؛ ثبت آگهی؛ انتشار با ناظر؛ نمایش در `/buy`
- [ ] آپلود تصویر و نمایش آن (CSP و دامنه‌ی R2)
- [ ] `/admin` فقط با ADMIN؛ ناظر هدایت می‌شود
- [ ] مرورگر → DevTools → Console: بدون خطای CSP
- [ ] Lighthouse (موبایل): Performance/Accessibility/PWA
- [ ] تست نصب: اندروید Chrome (دکمه‌ی «نصب»)، iOS Safari (Share ← Add to Home Screen)
- [ ] `docs/SECURITY.md` ← REVOKE دفتر حسابرسی اجرا شده

## محدودیت‌های PWA بر پلتفرم‌ها
- **iOS:** فقط Safari «افزودن به صفحه‌ی اصلی» دارد؛ رویداد `beforeinstallprompt` وجود ندارد (راهنمای دستی نمایش داده می‌شود). Push و برخی APIها محدودترند.
- **اندروید/دسکتاپ Chrome/Edge:** نصب با دکمه‌ی خود مرورگر یا دکمه‌ی «نصب» برنامه.
- **Firefox دسکتاپ:** نصب PWA پشتیبانی نمی‌شود.
- **آفلاین:** فقط صفحه‌ی «آفلاین» و فایل‌های ثابت؛ آگهی‌ها و هر داده‌ی خصوصی عمداً کش نمی‌شوند.

## عیب‌یابی
| نشانه | علت محتمل |
|---|---|
| ورود در production کار نمی‌کند | `DEMO_SHOW_OTP` تنظیم نشده (عمدی) |
| تصویر آگهی نمایش داده نمی‌شود | `R2_PUBLIC_URL` اشتباه/باکت غیرعمومی؛ خطای CSP در کنسول |
| «Too many connections» | `DATABASE_URL` باید Pooled باشد |
| تغییر SW اعمال نمی‌شود | `VERSION` در `public/sw.js` را بالا ببرید |
