# فاز ۱ — زیرساخت و سیستم طراحی

تاریخ: ۱۳ آبان ۱۴۰۵ · Tag: `v0.1.0` · شاخه: `phase/1-foundation`

## کارهای انجام‌شده
- پروژه‌ی Next.js (App Router) + TypeScript (strict) + Tailwind CSS v4
- **RTL کامل:** `<html lang="fa" dir="rtl">`، استفاده از Logical Properties (`ms/me/ps/pe/start/end`)، آیکون‌های جهت‌دار با `flipRtl`
- **فونت وزیرمتن** (پکیج `vazirmatn`)
- **ارقام فارسی** (`src/lib/format/`): `toPersianDigits`، `toEnglishDigits`، `formatNumber`، `formatToman`، `formatTomanShort` («۱۴ میلیارد تومان»)، `formatArea`، `formatRating`، `formatPercent`
- **موبایل ایران:** نرمال‌سازی به E.164، اعتبارسنجی، فرمت و ماسک
- **تقویم جلالی** (`src/lib/date/jalali.ts`): تبدیل دوطرفه، سال کبیسه، طول ماه، اعتبارسنجی، روز هفته، قالب‌بندی با منطقه‌ی زمانی تهران، ساخت UTC از تاریخ جلالی
- **توکن‌های طراحی** (کرم/ماسه/قهوه‌ای، شعاع، سایه) در `globals.css`
- **کامپوننت‌ها:** Button/ButtonLink، Card/DarkCard، Badge/DemoBadge، Input/Select/Field، Rating، PageHero، Container، Icon
- **لایه‌ها:** SiteHeader (دسکتاپ + منوی موبایل، آیتم فعال)، SiteFooter، ScrollTopButton، لینک «پرش به محتوا»
- **PWA پایه:** `manifest.ts`، آیکون‌ها (۱۹۲/۵۱۲/maskable/apple)، `public/sw.js` (فقط فایل‌های ثابت و صفحه‌ی آفلاین؛ هیچ API یا صفحه‌ی خصوصی کش نمی‌شود)، صفحه‌ی `/offline`
- هدرهای امنیتی پایه در `next.config.ts`
- صفحه‌ی `/design-system` برای مشاهده‌ی همه‌ی اجزا، و صفحه‌ی اصلی موقت
- **تست واحد:** ۱۶ تست (`npm test`) — همگی گذرا

## چگونه اجرا کنم
```bash
npm install
npm run dev          # http://localhost:3000  و  /design-system
npm test             # تست‌های واحد
npm run typecheck
npm run build && npm start   # برای تست PWA (Service Worker فقط در production ثبت می‌شود)
```

## متغیرهای محیطی
در این فاز **هیچ** متغیر محیطی لازم نیست.

## Deploy
Vercel → Add New Project → ریپو را Import کنید → Framework خودکار Next.js → Deploy (بدون Env).

## محدودیت‌ها و نکات (صادقانه)
- محیط ساخت این فاز به رجیستری npm دسترسی نداشت؛ بنابراین **`npm install`، `next build`، `tsc` و نمایش بصری اجرا و بررسی نشده‌اند**. فقط منطق خالص (اعداد، تاریخ، موبایل) واقعاً اجرا و تست شده است. اگر هنگام build خطایی دیدید، متن آن را بفرستید تا در همان فاز اصلاح شود.
- نام فایل CSS فونت (`vazirmatn/Vazirmatn-font-face.css`) و نسخه‌ی دقیق پکیج‌ها هنوز با نصب واقعی تأیید نشده است.
- تصویر هیرو هنوز گرادیان قهوه‌ای است؛ تصاویر نهایی در فاز ۲ می‌آیند.
- لینک‌های منو (`/buy`, `/rent` …) تا فاز ۲ به صفحه‌ی ۴۰۴ می‌روند.
- CSP کامل در فاز ۸.
- کامپوننت انتخابگر تاریخ جلالی (Date Picker) در فاز ۵ (رزرو بازدید) ساخته می‌شود؛ منطق تبدیل آن آماده است.

## فاز بعد
فاز ۲: صفحه‌ی اصلی، خرید، اجاره، مشاوران، تحلیل بازار، بررسی قیمت (ظاهر) طبق تصاویر مرجع — با داده‌ی نمایشی برچسب‌دار تا دیتابیس واقعی در فاز ۴.
