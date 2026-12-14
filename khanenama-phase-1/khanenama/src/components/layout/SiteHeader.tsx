"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MAIN_NAV } from "@/config/nav";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "./Logo";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * هدر ریسپانسیو: دسکتاپ = لوگو (راست) + منو + دکمه‌ی ورود (چپ)؛ موبایل = منوی کشویی.
 * ورود/آواتار واقعی در فاز ۳ (احراز هویت) اضافه می‌شود؛ اکنون دکمه به /login لینک است.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // با تغییر صفحه، منوی موبایل بسته شود
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-sand-300/50 bg-cream-100/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[72px]">
        <Logo />

        <nav aria-label="منوی اصلی" className="hidden items-center gap-1 lg:flex">
          {MAIN_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative px-3 py-2 text-sm font-semibold transition-colors hover:text-brown-700",
                  active ? "text-brown-900 after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:bg-brown-700" : "text-brown-800/80",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden h-10 items-center gap-2 rounded-[var(--radius-control)] bg-brown-700 px-4 text-sm font-semibold text-cream-50 hover:bg-brown-800 sm:inline-flex"
          >
            <Icon name="user" size={18} />
            ورود / ثبت‌نام
          </Link>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-brown-800 hover:bg-cream-200 lg:hidden"
            aria-label={open ? "بستن منو" : "باز کردن منو"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? "close" : "menu"} size={24} />
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="منوی موبایل" className="border-t border-sand-300/50 bg-cream-50 lg:hidden">
          <ul className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3">
            {MAIN_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn("flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-3 text-sm font-semibold", active ? "bg-sand-300/60 text-brown-900" : "text-brown-800 hover:bg-cream-200")}
                  >
                    <Icon name={item.icon} size={20} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li className="pt-2">
              <Link href="/login" className="flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-brown-700 text-sm font-semibold text-cream-50">
                <Icon name="user" size={18} />
                ورود / ثبت‌نام
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
