import type { Metadata } from "next";
import { StaticPage } from "@/components/layout/StaticPage";

export const metadata: Metadata = { title: "سوالات متداول" };

const FAQ: Array<[string, string]> = [
  ["آیا آگهی‌های خانه‌نما واقعی هستند؟", "نسخه‌ی فعلی نمایشی است و آگهی‌ها واقعی نیستند. پس از فاز ۴ آگهی‌های واقعی با تأیید ناظر منتشر می‌شوند."],
  ["بررسی قیمت چگونه کار می‌کند؟", "قیمت ملک با آگهی‌های مشابه ثبت‌شده مقایسه می‌شود. اگر داده‌ی کافی نباشد، «داده‌ی ناکافی» اعلام می‌شود و عددی حدس زده نمی‌شود. این بررسی نظر کارشناسی رسمی نیست."],
  ["چرا آدرس دقیق ملک نمایش داده نمی‌شود؟", "برای حفظ حریم خصوصی مالک، فقط محله و موقعیت تقریبی عمومی است و آدرس دقیق برای کاربران مجاز نمایش داده می‌شود."],
  ["نشان «تأییدشده» یعنی چه؟", "یعنی ناظر خانه‌نما مدارک مشاور را بررسی کرده است. مشاوران بدون بررسی این نشان را ندارند."],
  ["چطور زمان بازدید رزرو کنم؟", "پس از ورود با شماره موبایل، از صفحه‌ی ملک زمان آزاد مالک یا مشاور را انتخاب می‌کنید (فاز ۵)."],
];

export default function FaqPage() {
  return (
    <StaticPage title="سوالات متداول" subtitle="پاسخ پرسش‌های رایج">
      <div className="flex flex-col gap-3">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group rounded-[var(--radius-control)] border border-sand-300 bg-cream-100 px-4 py-3">
            <summary className="cursor-pointer list-none font-bold marker:hidden">{q}</summary>
            <p className="mt-2 text-sm leading-7">{a}</p>
          </details>
        ))}
      </div>
    </StaticPage>
  );
}
