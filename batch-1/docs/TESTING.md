# تست‌ها

## ۱) تست‌های منطق — `npm test` (≈۱۸۰ تست، بدون دیتابیس/شبکه)
`node:test` + `tsx`. هر ماژول (auth، property، appointment، pricing، agent، report، audit، admin) با ذخیره‌ساز درون‌حافظه تست می‌شود.

پوشش بر اساس نیازمندی‌های مستند اصلی:
| موضوع | کجا |
|---|---|
| OTP، انقضا، brute-force، نشست | `src/modules/auth/*.test.ts` |
| مجوزها (RBAC) و جدایی مدیر/ناظر | `src/modules/rbac`، `admin.test.ts`، `moderation` |
| ثبت/ویرایش/جست‌وجوی آگهی، مالکیت (IDOR) | `src/modules/property/*.test.ts` |
| آپلود فایل (magic-byte، اندازه) | `src/modules/property/*image*.test.ts` |
| داده‌ی نقشه (مختصات تقریبی) | `src/modules/property/*` |
| رزرو بازدید و جلوگیری از رزرو دوباره | `src/modules/appointment/*.test.ts` |
| ارزیابی قیمت و تحلیل بازار | `src/modules/pricing/*.test.ts` |
| اقدام ناظر / مدیر + دفتر حسابرسی | `moderation`, `agent`, `report`, `admin`, `audit` |
| اعتبارسنجی ورودی و عملیات حساس | همه‌ی ماژول‌ها |
| **ممیزی ایستای API:** CSRF، نیاز به ورود، rate limit، force-dynamic | `src/lib/sw-and-api-audit.test.ts` |
| **Service Worker:** هیچ مسیر خصوصی کش نمی‌شود | همان فایل |
| هدرهای امنیتی/CSP، env production، تشخیص نصب PWA | `security-headers`, `env-check`, `pwa` |

## ۲) تست‌های مرورگر — `npm run build && npm run e2e`
Playwright روی سه پروژه: دسکتاپ، موبایل (Pixel 7)، تبلت. روی build محلی در حالت نمایشی (بدون دیتابیس) اجرا می‌شود.
- `e2e/public.spec.ts`: RTL/lang، صفحه‌های عمومی، ۴۰۴، سرریز افقی، manifest، SW، هدرهای امنیتی، robots، خطای CSP در کنسول.
- `e2e/auth-and-access.spec.ts`: هدایت مهمان از پنل‌ها، رد CSRF، API پنل‌ها بدون ورود، cron بدون راز، ورود با OTP، بسته‌بودن `/admin` و `/moderation` برای کاربر عادی، خروج.

یک‌بار: `npm run e2e:install`. گزارش خطا: `npx playwright show-report`.

## ۳) آنچه خودکار نیست (دستی)
- نصب PWA روی دستگاه واقعی (اندروید/iOS) و رفتار آفلاین
- جریان کامل با دیتابیس واقعی (Neon): ثبت آگهی ← ناظر ← انتشار ← رزرو ← پذیرش
- آپلود واقعی به R2 و نمایش تصویر
- Lighthouse و بازبینی بصری (RTL، کنتراست) روی موبایل/تبلت/دسکتاپ
- تست نفوذ حرفه‌ای قبل از سرویس واقعی

## CI
`.github/workflows/ci.yml`: typecheck ← test ← build ← e2e روی هر push/PR.
