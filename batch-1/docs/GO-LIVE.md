# راه‌اندازی زنده — فقط کارهای شما، به ترتیب

> هر مرحله را انجام دهید و نتیجه را بنویسید. رمزها (آدرس دیتابیس، کلیدها) را **فقط** در `.env.local` و Vercel بگذارید؛ در چت یا GitHub نفرستید.

## الف) دیتابیس (Neon) — ۵ دقیقه
1. neon.tech ← ورود ← **Create project** (نام `khanenama`، منطقه‌ی اروپا).
2. در **Connection Details**: با **Pooled connection** روشن، آدرس را کپی کنید ← `DATABASE_URL`. با آن خاموش، آدرس را دوباره کپی کنید ← `DIRECT_URL`.

## ب) اتصال دیتابیس روی کامپیوتر خودتان
فایل `.env.local` را باز کنید و این خط‌ها را پر/اضافه کنید (آدرس‌ها را از مرحله‌ی الف بگذارید):
```
DATABASE_URL=postgresql://...pooled...
DIRECT_URL=postgresql://...direct...
DEMO_SHOW_OTP=true
```
سپس در ترمینال داخل پوشه‌ی پروژه (فایل‌های جدید را اول Replace کرده باشید):
```
npm install
npm run db:push
```
`db:push` جدول‌ها را از روی schema می‌سازد (برای دمو کافی است؛ نیازی به migration نیست). باید پایانش `Your database is now in sync` را ببینید.

## پ) ساخت مدیر و داده‌ی نمونه
```
npm run make-admin -- 09123456789
npm run db:seed
```
(شماره‌ی خودتان را بگذارید.) بعد `npm run dev` را بزنید، با همان شماره وارد شوید و `http://localhost:3000/admin` را باز کنید؛ باید پنل مدیر را ببینید.

## ت) GitHub
مخزن را بسازید و push کنید (راهنمای قبلی). `.env.local` نباید در لیست `git status` باشد.

## ث) Vercel — ۱۰ دقیقه
1. vercel.com ← ورود با GitHub ← **Add New → Project** ← مخزن `khanenama` ← Import.
2. قبل از Deploy، در **Environment Variables** این‌ها را اضافه کنید:

| نام | مقدار |
|---|---|
| `SESSION_SECRET` | یک رشته‌ی تصادفی ≥۳۲ حرف (غیر از مقدار محلی) |
| `DATABASE_URL` | همان Pooled |
| `DIRECT_URL` | همان Direct |
| `DEMO_SHOW_OTP` | `true` |
| `AUTO_APPROVE` | `false` |

3. **Deploy** را بزنید. بعد از چند دقیقه یک آدرس `https://khanenama-xxxx.vercel.app` می‌گیرید.

## ج) بررسی نهایی
- `آدرس-شما/api/health` ← `{"ok":true,...}`
- ورود با شماره‌ی خودتان ← `/admin` باز می‌شود
- یک آگهی ثبت کنید ← با پنل `/moderation` تأیید کنید ← در `/buy` دیده شود

## بعداً (اختیاری برای فاز ۱۰/۱۱)
R2 (تصاویر)، Upstash (محدودیت نرخ)، `CRON_SECRET`، قفل دفتر حسابرسی (`docs/SECURITY.md`). تصاویر بدون R2 آپلود نمی‌شوند؛ آگهی‌های نمونه با تصویر آماده نمایش داده می‌شوند.
