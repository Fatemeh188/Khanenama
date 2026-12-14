import type { ReactNode } from "react";

/**
 * بنر قهوه‌ای بالای صفحات داخلی (طبق مرجع): عنوان و زیرعنوان سمت راست، آیکون خانه، تصویر شهر سمت چپ.
 * تصویر پس‌زمینه در فاز ۲ از دارایی‌های نهایی جایگزین می‌شود؛ اکنون گرادیان قهوه‌ای است.
 */
export function PageHero({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-l from-brown-800 via-brown-700 to-brown-500">
      <div className="mx-auto flex min-h-40 max-w-7xl flex-col justify-center gap-2 px-4 py-8 sm:px-6 md:min-h-44">
        <h1 className="text-2xl font-extrabold text-cream-50 sm:text-3xl">{title}</h1>
        {subtitle && <p className="max-w-xl text-sm text-cream-200 sm:text-base">{subtitle}</p>}
        {children}
      </div>
      <svg aria-hidden="true" viewBox="0 0 120 120" className="pointer-events-none absolute -start-6 -bottom-8 h-48 w-48 text-cream-50/10">
        <path d="M10 60 60 15l50 45M25 55v50h70V55M50 105V75h20v30" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </section>
  );
}
