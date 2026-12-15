# فاز ۹ — PWA نهایی، تست و آماده‌سازی Production

Tag: `v1.0.0` · شاخه: `phase/9-production`

## چه ساخته شد
- **Service Worker (v2):** اصلاح باگ امنیتی — مسیر پنل ناظر `/moderation` در فهرست خصوصی نبود (`/moderator` اشتباه بود)؛ تطبیق مسیرها قطعه‌محور شد تا `/agent` (پنل) با `/agents` (عمومی) اشتباه نشود.
- **پیشنهاد نصب (`InstallPrompt`):** دکمه‌ی نصب (Chrome/Edge/اندروید)، راهنمای دستی iOS Safari، پیام برای مرورگرهای iOS غیر Safari؛ پس از «بعداً» دیگر نمایش داده نمی‌شود.
- **`/api/health`** برای مانیتورینگ (بدون جزئیات پیکربندی).
- **`npm run check:env`:** بررسی پیکربندی production (راز کوتاه، `AUTO_APPROVE=true`، R2 ناقص، نشان بدون کلید…).
- **تست‌های ایستا:** ممیزی همه‌ی مسیرهای API (CSRF، لزوم ورود، rate limit ورود/OTP، force-dynamic، GETهای مجاز) و رفتار SW با اجرای واقعی `sw.js` در sandbox.
- **E2E با Playwright** (دسکتاپ/موبایل/تبلت) و **CI در GitHub Actions**.
- **مستندات:** `DEPLOYMENT.md` (Vercel/Neon/R2/Upstash/نقشه/چک‌لیست/عیب‌یابی)، `TESTING.md`، README.

## ⚠️ محدودیت‌ها و تأییدنشده‌ها (صادقانه)
- محیط ساخت به npm دسترسی ندارد: `npm install`، `next build`، `tsc` کامل، `prisma migrate` و **خود تست‌های Playwright اجرا نشد**. تست‌های منطق/ایستا (۱۸۰ تست) اجرا شد و سبز است.
- **E2E نوشته شد ولی هرگز اجرا نشده**؛ احتمال دارد انتخابگرها یا زمان‌بندی‌ها پس از اولین اجرا نیاز به اصلاح جزئی داشته باشند (مثلاً متن عنوان `h1` در همه‌ی صفحه‌ها، یا ۴۰۳/۴۰۱ دقیق مسیرها).
- **`prisma/migrations` در مخزن نیست** — باید یک‌بار `npm run db:migrate -- --name init` بزنید و کامیت کنید (DEPLOYMENT.md).
- **پیامک واقعی وصل نیست.** ورود در production فقط با `DEMO_SHOW_OTP=true` (حالت دمو) کار می‌کند؛ این برای رزومه مناسب است نه برای کاربران واقعی.
- **تأییدنشده:** رفتار CSP در مرورگر واقعی با build واقعی، نصب روی iOS/اندروید، Lighthouse، عملکرد با دیتابیس واقعی، همه‌ی ذخیره‌سازهای Prisma.
- CSP بدون nonce (`'unsafe-inline'`) است؛ سخت‌تر کردن آن نیازمند بررسی با build واقعی است.
- بهینه‌سازی کارایی فقط در حد پیش‌فرض‌های Next (بدون اندازه‌گیری).
- کاشی‌های OSM عمومی برای ترافیک سنگین مناسب نیستند.

## قدم‌های شما (به ترتیب)
1. `npm install` ← `npm test` ← `npm run typecheck` (خطاهای احتمالی تایپ را برایم بفرستید).
2. `npm run db:migrate -- --name init` و کامیت `prisma/migrations`.
3. `npm run build` ← `npm run e2e:install` ← `npm run e2e`.
4. `docs/DEPLOYMENT.md` را گام‌به‌گام برای Neon/R2/Upstash/Vercel دنبال کنید.
5. ساخت ADMIN با SQL، `REVOKE` دفتر حسابرسی، `npm run db:seed`.
