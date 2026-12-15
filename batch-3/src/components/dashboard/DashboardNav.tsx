"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format/number";

type NavItem = { href: string; label: string; icon: IconName; badge?: "unread" };
const ITEMS: NavItem[] = [
  { href: "/dashboard", label: "نمای کلی", icon: "home" },
  { href: "/dashboard/appointments", label: "درخواست‌های بازدید", icon: "calendar" },
  { href: "/dashboard/messages", label: "پیام‌ها", icon: "chat" },
  { href: "/dashboard/notifications", label: "اعلان‌ها", icon: "bell", badge: "unread" },
  { href: "/dashboard/evaluations", label: "بررسی‌های قیمت", icon: "chart" },
  { href: "/dashboard/searches", label: "جست‌وجوهای ذخیره‌شده", icon: "search" },
  { href: "/account/favorites", label: "علاقه‌مندی‌ها", icon: "heart" },
  { href: "/account/properties", label: "آگهی‌های من", icon: "floors" },
  { href: "/agent", label: "پنل مشاور", icon: "user" },
  { href: "/account", label: "حساب و تنظیمات", icon: "user" },
];
const MODERATOR_ITEM: NavItem = { href: "/moderation", label: "پنل ناظر", icon: "shield" };
const ADMIN_ITEM: NavItem = { href: "/admin", label: "پنل مدیر", icon: "shield" };

export function DashboardNav({ unread, isModerator = false, isAdmin = false }: { unread: number; isModerator?: boolean; isAdmin?: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="منوی داشبورد" className="rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 p-2 shadow-[var(--shadow-card)]">
      <ul className="flex gap-1 overflow-x-auto lg:flex-col">
        {[...ITEMS, ...(isModerator ? [MODERATOR_ITEM] : []), ...(isAdmin ? [ADMIN_ITEM] : [])].map((i) => {
          const active = i.href === "/dashboard" ? path === "/dashboard" : path.startsWith(i.href);
          return (
            <li key={i.href} className="shrink-0">
              <Link href={i.href} aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2.5 text-sm font-semibold hover:bg-cream-200", active && "bg-brown-700 text-on-brand hover:bg-brown-700")}>
                <Icon name={i.icon} size={18} />
                <span className="whitespace-nowrap">{i.label}</span>
                {i.badge === "unread" && unread > 0 && <span className="ms-auto rounded-full bg-danger-600 px-2 text-xs text-white" aria-label={`${formatNumber(unread, 0)} اعلان خوانده‌نشده`}>{formatNumber(unread, 0)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
