import Image from "next/image";
import type { ReactNode } from "react";

/**
 * بنر بالای صفحات (مطابق مرجع): عکس شهر سمت چپ، پوشش قهوه‌ای سمت راست با عنوان و زیرعنوان.
 * تصویر از طرح مرجع بریده شده و موقت است (docs/phases/phase-2.md).
 */
export function PageHero({ title, subtitle, children, tall = false }: { title: string; subtitle?: string; children?: ReactNode; tall?: boolean }) {
  return (
    <section className="relative isolate overflow-hidden bg-brown-700">
      <Image
        src="/demo/misc/hero-city.jpg"
        alt=""
        width={2100}
        height={308}
        priority
        className="absolute left-0 top-0 -z-20 h-full w-[85%] object-cover object-left"
      />
      {/* پوشش قهوه‌ای: از راست کاملاً پر، به سمت چپ محو می‌شود */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-l from-brown-800 from-30% via-brown-700/85 via-55% to-brown-700/10" />
      <div className={`mx-auto flex max-w-7xl flex-col justify-center gap-2 px-4 py-8 sm:px-6 ${tall ? "min-h-72 md:min-h-80" : "min-h-40 md:min-h-44"}`}>
        <h1 className="text-2xl font-extrabold text-on-brand sm:text-3xl">{title}</h1>
        {subtitle && <p className="max-w-xl text-sm text-on-brand-2 sm:text-base">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
