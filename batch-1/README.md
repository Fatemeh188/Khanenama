# خانه‌نما — Khanenama

پلتفرم فارسی خرید، اجاره و ارزیابی قیمت ملک (بازار ایران): آگهی، مشاوران، نقشه، رزرو بازدید، تحلیل بازار و بررسی منصفانه بودن قیمت.

**نسخه‌ی ۱.۰.۰** — همه‌ی فازها کامل شد (جزئیات و محدودیت‌های تأییدنشده: [docs/phases/phase-9.md](docs/phases/phase-9.md)).

```bash
cp .env.example .env.local   # SESSION_SECRET را پر کنید
npm install && npm run dev
npm test            # تست‌های منطق (بدون نیاز به دیتابیس)
npm run build && npm run e2e   # تست‌های مرورگر (Playwright)
npm run check:env   # بررسی پیکربندی production
```

## مستندات
- [معماری](docs/ARCHITECTURE.md)
- [دیتابیس و ERD](docs/DATABASE.md)
- [نقشه‌ی راه، Git و Deploy](docs/ROADMAP.md)
- [راهنمای استقرار](docs/DEPLOYMENT.md)
- [امنیت](docs/SECURITY.md)
- [تست](docs/TESTING.md)
- [راه‌اندازی زنده (گام‌به‌گام)](docs/GO-LIVE.md)
- [مرور طراحی مرجع](docs/DESIGN-REFERENCE.md)

## فازها
۰ معماری ✅ · ۱ زیرساخت ✅ · ۲ سایت عمومی ✅ · ۳ ورود OTP ✅ · ۴ آگهی و دیتابیس ✅ · ۵ داشبورد و بازدید ✅ · ۶ ارزیابی قیمت ✅ · ۷ مشاور/ناظر ✅ · ۸ مدیر و امنیت ✅ · ۹ PWA و Production ✅
