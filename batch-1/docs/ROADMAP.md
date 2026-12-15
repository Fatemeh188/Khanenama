# نقشه‌ی راه فازها + راهنمای Git و Deploy

هر فاز = یک شاخه‌ی `phase/N-نام` → Pull Request → merge به `main` → Tag → Deploy.
تاریخ کامیت‌ها همان تاریخ واقعی انجام کار است و در تاریخچه‌ی گیت‌هاب می‌ماند.

| فاز | محتوا | Tag | چه چیزی Deploy می‌شود |
|---|---|---|---|
| ۰ | معماری، دیتابیس، نقشه‌ی راه، تصاویر مرجع | `v0.0.0-phase-0` | **فقط گیت‌هاب** (بدون Deploy، چون هنوز کدی نیست) |
| ۱ | زیرساخت، RTL، اعداد فارسی، تاریخ جلالی، Design System، PWA پایه | `v0.1.0` | اولین Deploy روی Vercel (صفحه‌ی نمونه‌ی Design System) — فقط ریپو را به Vercel وصل کنید، بدون Env |
| ۲ | سایت عمومی (صفحه اصلی، خرید، اجاره، جزئیات، مشاوران، مقایسه، تحلیل بازار، درباره/تماس) با طراحی مرجع | `v0.2.0` | Deploy Preview؛ داده‌ی نمایشی با برچسب |
| ۳ | OTP، Mock SMS، Session، RBAC، پروفایل | `v0.3.0` | نیاز به: `DATABASE_URL`, `SESSION_SECRET` |
| ۴ ✅ | دیتابیس واقعی، CRUD آگهی، آپلود تصویر، جستجو/فیلتر، علاقه‌مندی، نقشه | `v0.4.0` | نیاز به: Postgres، R2 (`R2_*`)، کلید نقشه |
| ۵ ✅ | داشبورد کاربر، رزرو بازدید، اعلان‌ها | `v0.5.0` | Migration + Cron |
| ۶ ✅ | ارزیابی قیمت و تحلیل بازار واقعی | `v0.6.0` | Upstash برای Rate limit |
| ۷ ✅ | پنل مشاور و ناظر | `v0.7.0` | |
| ۸ ✅ | پنل مدیر، AuditLog، سخت‌سازی امنیت و تست | `v0.8.0` | Migration `admin` + اولین ADMIN با SQL |
| ۹ ✅ | PWA نهایی، E2E، Production | `v1.0.0` | **Production روی دامنه‌ی نهایی** |

## دستورهای Git هر فاز

```bash
git checkout -b phase/N-name
# ... کار ...
git add -A
git commit -m "feat(phase-N): توضیح کوتاه"
git push -u origin phase/N-name      # سپس Pull Request در گیت‌هاب و Merge
git checkout main && git pull
git tag -a vX.Y.Z -m "Phase N"
git push origin vX.Y.Z
```

## وصل کردن به گیت‌هاب (یک‌بار)

```bash
git remote add origin https://github.com/<username>/khanenama.git
git push -u origin main --tags
```

## وصل کردن به Vercel (از فاز ۱ به بعد)
Vercel → Add New Project → Import ریپوی گیت‌هاب → Framework: Next.js → اضافه کردن Environment Variables همان فاز → Deploy. از آن به بعد هر push به `main` = Deploy پروداکشن و هر PR = Preview.
